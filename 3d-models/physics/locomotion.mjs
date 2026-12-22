import { createCharacterPhysics } from './character-physics.mjs'
import { bodyMotion } from './body-motion.mjs'
import { createChatjipLife } from '../chatjip/chatjip-life.mjs'
import { createCharacterLife } from '../gemhwang/game/gemhwang-life.mjs'

// Flat, metre-scale play space. Align gait phase at left stance, not clip start.
// The four game files have different shoe soles, strides and initial poses.
export const radius = 34
export const tick = 1 / 60
const presets = {
  j: {
    clips: ['ChatjipV1_Idle_Loop', 'ChatjipV1_Walk_Loop', 'ChatjipV1_Run_Loop'],
    floor: 0.042,
    strides: [1.315, 5.28],
    phases: [0.14, 0.061],
  },
  g: {
    clips: ['GemV4_StandBreathe_Loop', 'GemV4_Walk_Loop', 'GemV4_Jog_Loop'],
    floor: 0,
    strides: [1.49, 4.66],
    phases: [0.18, 0.057],
  },
  c: { clips: ['idle', 'walk', 'run'], floor: 0, strides: [1.37, 2.64], phases: [0.13, 0.66] },
}
const clamp = (x, lo = 0, hi = 1) => Math.max(lo, Math.min(hi, x))
const ease = (x) => clamp(x) ** 2 * (3 - 2 * clamp(x))
const lerp = (a, b, t) => a + (b - a) * t
const chase = (value, goal, hz, dt) => lerp(value, goal, 1 - Math.exp(-hz * dt))
const wrap = (x) => Math.atan2(Math.sin(x), Math.cos(x))
const anticipation = 8 * tick,
  flight = 0.7,
  recovery = 0.32
const jumpHeight = 0.5 * 10.8 * (flight / 2) ** 2

// Solve the two leg segments in their animated bend plane. The foot keeps its
// world orientation, so the heel can lift and roll onto the toe during stance.
function legSolver(T) {
  const V = () => new T.Vector3(),
    Q = () => new T.Quaternion()
  const a = V(),
    b = V(),
    c = V(),
    to = V(),
    axis = V(),
    pole = V(),
    knee = V(),
    v = V(),
    w = V()
  const footQ = Q(),
    rot = Q(),
    parent = Q(),
    local = Q()
  function aim(bone, from, goal) {
    bone.parent.getWorldQuaternion(parent)
    rot.setFromUnitVectors(from.normalize(), goal.normalize())
    bone.quaternion.premultiply(local.copy(parent).invert().multiply(rot).multiply(parent))
    bone.updateMatrixWorld(true)
  }
  return ({ top, mid, foot }, offset) => {
    if (offset.lengthSq() < 1e-10) return
    a.setFromMatrixPosition(top.matrixWorld)
    b.setFromMatrixPosition(mid.matrixWorld)
    c.setFromMatrixPosition(foot.matrixWorld)
    foot.getWorldQuaternion(footQ)
    axis.subVectors(c, a).normalize()
    pole.subVectors(b, a)
    pole.addScaledVector(axis, -pole.dot(axis))
    const bend = pole.length()
    if (bend < 0.006) return
    const u = b.distanceTo(a),
      l = c.distanceTo(b)
    to.copy(c).addScaledVector(offset, ease((bend - 0.006) / 0.034))
    axis.subVectors(to, a)
    const d = clamp(axis.length(), Math.abs(l - u) + 0.005, u + l - 0.0002)
    axis.normalize()
    pole.addScaledVector(axis, -pole.dot(axis)).normalize()
    const h = (u * u - l * l + d * d) / (2 * d)
    knee
      .copy(a)
      .addScaledVector(axis, h)
      .addScaledVector(pole, Math.sqrt(Math.max(0, u * u - h * h)))
    to.copy(a).addScaledVector(axis, d)
    aim(top, v.subVectors(b, a), w.subVectors(knee, a))
    b.setFromMatrixPosition(mid.matrixWorld)
    c.setFromMatrixPosition(foot.matrixWorld)
    aim(mid, v.subVectors(c, b), w.subVectors(to, b))
    foot.quaternion.copy(mid.getWorldQuaternion(parent).invert()).multiply(footQ)
    foot.updateMatrixWorld(true)
  }
}

// Track a small support hull from the actual skinned soles. Re-evaluate it after
// blending and compression. Keep the deliberate flight interval of a running gait.
function sampleSoles(T, root) {
  const point = new T.Vector3(),
    dir = new T.Vector3()
  const sides = [[], []]
  root.updateMatrixWorld(true)
  root.traverse((o) => {
    if (!o.isSkinnedMesh || !o.visible) return
    if (!o.geometry.boundingBox) o.geometry.computeBoundingBox()
    const bounds = o.geometry.boundingBox.clone().applyMatrix4(o.matrixWorld)
    if (bounds.min.y > 0.24) return
    const candidates = [[], []]
    const n = o.geometry.attributes.position.count
    for (let i = 0; i < n; i++) {
      o.getVertexPosition(i, point).applyMatrix4(o.matrixWorld)
      if (point.y < 0.13) candidates[point.x > 0 ? 0 : 1].push({ i, p: point.clone() })
    }
    candidates.forEach((list, s) => {
      if (!list.length) return
      const keep = new Set()
      for (const a of [-1, -0.4, -0.08, 0, 0.08, 0.4, 1]) {
        for (const b of [-2, -1, -0.3, -0.06, 0, 0.06, 0.3, 1, 2]) {
          dir.set(a, 1, b)
          let best = Infinity,
            index
          for (const { i, p } of list) {
            const score = p.dot(dir)
            if (score < best) {
              best = score
              index = i
            }
          }
          keep.add(index)
        }
      }
      sides[s].push({ o, ids: [...keep] })
    })
  })
  if (sides.some((s) => s.length === 0)) throw Error('신발의 접지점을 찾지 못했습니다.')
  const solve = legSolver(T)
  return sides.map((side) => {
    const points = side.flatMap(({ o, ids }) =>
      ids.map((i) => ({ o, i, p: new T.Vector3(), last: new T.Vector3() })),
    )
    const offset = new T.Vector3(),
      residual = new T.Vector3(),
      delta = new T.Vector3()
    function sample() {
      let min = Infinity
      for (const { o, i, p } of points) {
        o.getVertexPosition(i, p).applyMatrix4(o.matrixWorld)
        min = Math.min(min, p.y)
      }
      return min
    }
    function plant(leg, y, turn, dt) {
      let total = 0
      residual.setScalar(0)
      for (const { p, last } of points) {
        p.y += y
        const weight = 1 - ease((Math.max(last.y, p.y) - 0.003) / 0.017)
        residual.addScaledVector(delta.subVectors(last, p), weight)
        total += weight
      }
      if (dt === 0) offset.setScalar(0)
      else if (total > 0.015) {
        residual.multiplyScalar(1 / total).setY(0)
        const strength = 1 - 0.85 * Math.abs(turn)
        offset.lerp(residual, 0.86 * strength).clampLength(0, 0.108 * strength)
      } else offset.multiplyScalar(Math.exp(-dt * 26))
      solve(leg, offset)
      const height = sample()
      for (const { p, last } of points) last.copy(p)
      return height
    }
    return {
      sample,
      plant,
      lift(leg, amount) {
        delta.set(0, amount, 0)
        solve(leg, delta)
      },
    }
  })
}

// Gem v5 has her own gaze module, which also keeps the arms clear of the skirt.
// Give it the same calls as the Jipi one.
const gemMoods = {
  fun: ['smile', 0.55],
  effort: [{ browAngry: 0.3, eyeFun: 0.15, mouthFun: 0.12 }, 1],
  surprised: ['surprised', 0.55],
}
function createGemLife(T, root, options) {
  const life = createCharacterLife(T, root, options)
  const eye = root.getObjectByName('J_Adj_L_FaceEye')
  const ahead = new T.Vector3()
  return {
    restore: life.restore,
    reset: life.reset,
    update(dt, { velocity, target, mood }) {
      const speed = velocity.length()
      const moving = speed > 0.25
      if (moving) {
        eye.getWorldPosition(ahead).addScaledVector(velocity, 1.1 + 2.4 / speed)
        ahead.y -= 0.1
      }
      life.lookAt(target || (moving ? ahead : null))
      life.setExpression(...gemMoods[mood])
      life.update(dt)
    },
    // Yaw in degrees: head against the animated pose, eyes against the head.
    state: {
      head: {
        get x() {
          return life.state.head.y
        },
      },
      eye: {
        get x() {
          return life.state.eye.yaw
        },
      },
    },
  }
}

// Construct in bind pose. New Jipi game files include their own unarmed
// locomotion. Older versions can still take a separate unarmed source.
export function createRunner(T, id, gltf, source = gltf) {
  const root = gltf.scene,
    group = new T.Group()
  const preset = presets[id === 'n' ? 'j' : id]
  const node = (n) => root.getObjectByName(n),
    bone = (n) => node('J_Bip_' + n)
  const spear = node('spear')
  if (spear) spear.visible = false
  const flask = node('Flask')
  if (flask) flask.visible = false
  group.add(root)
  const soles = sampleSoles(T, root)
  const physics = createCharacterPhysics(T, root)
  // The newest Jipi and Gem files take gaze, blinks and shoulder helpers from these modules.
  const createLife = node('Finish_Shoulder_L1')
    ? createChatjipLife
    : node('J_Adj_L_UpperArmFan33') && createGemLife
  const life = createLife ? createLife(T, root, { seed: 5 }) : null
  const glance = new T.Vector3(),
    toward = new T.Vector3()
  let watched = false
  const mixer = new T.AnimationMixer(root)
  const nativeIdle = preset === presets.j && source.animations.some((c) => c.name === 'spear_idle')
  const motions = nativeIdle ? ['idle', 'walk', 'run'] : preset.clips
  const actions = motions.map((name) => {
    const input = source.animations.find((c) => c.name === name)
    if (!input) throw Error('동작을 찾지 못했습니다. ' + name)
    const clip = bodyMotion(T, input, source.scene, root)
    // Let the solver compute the deformation helpers from the final IK pose.
    clip.tracks = clip.tracks.filter((t) => t.name.startsWith('J_Bip_'))
    return mixer.clipAction(clip).play()
  })
  const head = bone('C_Head'),
    spine = bone('C_Spine'),
    chest = bone('C_Chest')
  const legs = ['L_', 'R_'].map((s) => ({
    top: bone(s + 'UpperLeg'),
    mid: bone(s + 'LowerLeg'),
    foot: bone(s + 'Foot'),
    arm: bone(s + 'UpperArm'),
    hand: bone(s + 'LowerArm'),
  }))
  const offsets = [head, spine, chest, ...legs.flatMap((l) => Object.values(l))].map((b) => [
    b,
    b.quaternion.clone(),
  ])
  // Mask only live offsets for A/B viewing. Never reset spring velocities
  // while orbiting or comparing a paused frame.
  const faces = [],
    secondary = []
  let show = true
  function visibility(on) {
    if (show === on) return
    for (const a of secondary) {
      const { o } = a
      if (on) {
        o.position.copy(a.x)
        o.quaternion.copy(a.q)
        if (a.values) a.values.forEach((v, i) => (o.morphTargetInfluences[i] = v))
      } else {
        a.x.copy(o.position)
        a.q.copy(o.quaternion)
        o.position.copy(a.p)
        o.quaternion.copy(a.bind)
        if (a.values)
          a.rest.forEach((v, i) => {
            a.values[i] = o.morphTargetInfluences[i]
            o.morphTargetInfluences[i] = v
          })
      }
    }
    show = on
    group.updateMatrixWorld(true)
  }
  root.traverse((o) => {
    if (o.isSkinnedMesh) o.frustumCulled = false
    if (/^(J_Sec_|Sway_|Finish_Bob)/.test(o.name) || o.morphTargetDictionary?.Pleat_front_L !== undefined)
      secondary.push({
        o,
        p: o.position.clone(),
        bind: o.quaternion.clone(),
        x: new T.Vector3(),
        q: new T.Quaternion(),
        rest: o.morphTargetInfluences?.slice(),
        values: o.morphTargetInfluences?.slice(),
      })
    if (o.morphTargetDictionary?.blink !== undefined) faces.push(o)
  })
  const airFlow = new T.Vector3(),
    velocity = new T.Vector3(),
    desired = new T.Vector3(),
    delta = new T.Vector3(),
    normal = new T.Vector3()
  // `watch` is an Object3D or world position she looks at once she stands still.
  const state = { velocity, position: group.position, soleHeights: [0, 0], watch: null }
  function reset() {
    const active = show
    visibility(true)
    physics.reset()
    life?.reset()
    glance.setScalar(0)
    watched = false
    velocity.setScalar(0)
    group.position.setScalar(0)
    group.rotation.set(0, 0, 0)
    Object.assign(state, {
      seconds: 0,
      phase: 0,
      yaw: 0,
      speed: 0,
      walk: 0,
      run: 0,
      bank: 0,
      lean: 0,
      turn: 0,
      brake: 0,
      edge: false,
      jump: -1,
      queue: 0,
      lead: 0,
      starting: false,
      height: 0,
      move: '대기',
      damp: 0,
      rest: 0,
    })
    pose(0)
    visibility(active)
  }
  const s = state
  // Input vector is in world XZ. The UI changes its reference yaw on a
  // change of direction, so orbiting can never steer a held straight run.
  function step(x, z, fast, jump, dt = tick) {
    s.seconds += dt
    if (jump) s.queue = 0.14
    if (s.jump >= 0) {
      s.jump += dt
      if (s.jump >= anticipation + flight + recovery) s.jump = -1
    }
    if (s.queue > 0 && (s.jump < 0 || s.jump > anticipation + flight + 0.13)) {
      s.jump = 0
      s.lead = s.phase > 0.12 && s.phase < 0.62 ? 0 : 1
      s.queue = 0
    }
    s.queue = Math.max(0, s.queue - dt)
    const air = s.jump >= anticipation && s.jump < anticipation + flight
    const landing = s.jump >= anticipation + flight
    const active = x * x + z * z > 0.0001
    const angle = active ? wrap(Math.atan2(x, z) - s.yaw) : 0
    const turnRate = air ? 5.1 : 11.5
    const turn = clamp(angle, -turnRate * dt, turnRate * dt)
    s.yaw = wrap(s.yaw + turn)
    const max = fast ? 4.65 : 1.23
    const steering = ease(1 - Math.abs(angle) / 2.02)
    desired
      .set(x, 0, z)
      .normalize()
      .multiplyScalar(max * steering)
    const previous = s.speed
    const reversing = velocity.dot(desired) < 0
    const braking = !active || reversing || Math.abs(angle) > 1.3
    const limit = air ? (active ? 4.8 : 1.6) : braking ? 28 : fast ? 15 : 16
    delta.subVectors(desired, velocity).clampLength(0, limit * dt)
    group.position.addScaledVector(velocity, dt).addScaledVector(delta, 0.5 * dt)
    velocity.add(delta)
    const radial = Math.hypot(group.position.x, group.position.z)
    s.edge = radial >= radius
    if (s.edge) {
      normal.copy(group.position).setY(0).normalize()
      group.position.addScaledVector(normal, radius - radial)
      velocity.addScaledVector(normal, -Math.max(0, velocity.dot(normal)))
    }
    s.speed = velocity.length()
    s.rest = active || s.speed > 0.05 || s.jump >= 0 ? 0 : s.rest + dt
    // Look where the stick points, so the eyes lead a change of direction.
    if (active) glance.set(x, 0, z).setLength(Math.max(1.7, s.speed))
    else glance.copy(velocity)
    if (previous > 2.15 && (braking || s.edge) && !air) s.brake = 0.32
    else s.brake = Math.max(0, s.brake - dt)
    s.turn = chase(s.turn, turn / (dt * turnRate), 17, dt)
    s.bank = chase(s.bank, clamp(s.turn * (0.26 + s.speed * 0.075), -0.6, 0.6), 11, dt)
    s.lean = chase(s.lean, clamp((s.speed - previous) / dt / 18, -1, 1), 13, dt)
    const slow = ease((s.speed - 0.03) / 1.17),
      quick = clamp((s.speed - 1.23) / 3.42)
    if (s.walk < 0.01 && active) s.starting = true
    if (s.walk > 0.92 || (!active && s.walk < 0.01)) s.starting = false
    s.walk = chase(s.walk, Math.max(slow, Math.abs(s.turn) * 0.42), 15, dt)
    s.run = chase(s.run, quick, 23, dt)
    if (s.speed < 0.001 && s.walk < 0.001) {
      s.walk = 0
      s.run = 0
      s.phase = 0
    }
    const stride = lerp(...preset.strides, s.run)
    const cadence = clamp(s.speed / stride, 0.72, 1.88)
    const lift = clamp((s.jump - anticipation) / flight)
    s.height = 4 * jumpHeight * lift * (1 - lift)
    // Use the swing foot for landing. Once the locomotion weight is zero
    // in mid-air, start its next contact from just before heel strike.
    if (air && lift >= 0.45) {
      const plant = (s.lead === 0 ? 1 : 0.5) - lerp(0.105, 0.012, s.run)
      s.phase = (plant - (1 - lift) * flight * cadence * 0.56 + 1) % 1
    } else s.phase = (s.phase + dt * cadence * (1 - ease(s.height / 0.35))) % 1
    s.move = air
      ? lift < 0.5
        ? '점프'
        : '하강'
      : landing
        ? '착지'
        : s.jump >= 0
          ? '도약 준비'
          : s.edge
            ? '경계'
            : Math.abs(angle) > 0.22 || Math.abs(s.turn) > 0.3
              ? '방향 전환'
              : s.brake > 0
                ? '급정지'
                : s.speed > 1.5
                  ? '달리기'
                  : s.speed > 0.01
                    ? '걷기'
                    : '대기'
    pose(dt)
  }
  // Someone standing in front is worth a look. The two limits keep her from
  // flickering between looking and not looking at the edge of the range.
  function attention() {
    if (!s.watch || s.rest < 0.45) return (watched = false)
    if (s.watch.isObject3D) s.watch.getWorldPosition(toward)
    else toward.copy(s.watch)
    const side = Math.abs(wrap(Math.atan2(toward.x - group.position.x, toward.z - group.position.z) - s.yaw))
    return (watched = side < (watched ? 1.4 : 1.2))
  }
  function pose(dt) {
    const active = show
    visibility(true)
    physics.restore()
    life?.restore()
    // Restore even when the mixer skips writing an unchanged sampled value.
    for (const [b, q] of offsets) b.quaternion.copy(q)
    const inAir = ease(s.height / 0.36)
    const ride = s.walk * (1 - inAir)
    const weight = [1 - ride, ride * (1 - s.run), ride * s.run]
    actions.forEach((action, i) => {
      const duration = action.getClip().duration
      action.time = i ? ((s.phase + preset.phases[i - 1]) % 1) * duration : s.seconds % duration
      action.setEffectiveWeight(weight[i])
    })
    mixer.update(0)
    for (const [b, q] of offsets) q.copy(b.quaternion)
    const land = s.jump - anticipation - flight
    const prep = s.jump >= 0 && s.jump < anticipation ? Math.sin((Math.PI * s.jump) / anticipation) : 0
    const shock =
      land < 0 ? 0 : land < 0.085 ? ease(land / 0.085) : 1 - ease((land - 0.085) / (recovery - 0.085))
    const stop = s.brake > 0 ? Math.sin((Math.PI * s.brake) / 0.32) : 0
    const bend = clamp(0.76 * prep + shock + 0.46 * stop) * (1 - 0.62 * s.run)
    s.damp = bend
    const lift = clamp((s.jump - anticipation) / flight)
    const idle = 1 - Math.max(s.walk, inAir, bend)
    // Only the older external stance needs its wide guard pose relaxed.
    const relax = preset === presets.j && !nativeIdle ? idle : 0
    spine.rotateZ(0.026 * relax)
    head.rotateY(0.13 * relax)
    if (!nativeIdle) head.rotateX((id === 'c' ? 0.085 : 0.057) * idle)
    spine.rotateX(-0.095 * s.lean - 0.18 * bend - 0.08 * inAir)
    spine.rotateZ(0.31 * s.bank)
    chest.rotateY(s.turn * 0.21)
    head.rotateY(0.23 * s.turn)
    head.rotateX(0.09 * bend + 0.04 * inAir)
    for (let i = 0; i < 2; i++) {
      const l = legs[i],
        lead = s.lead === i,
        sign = i === 0 ? 1 : -1
      const tuck = (lead ? 1.22 - 0.42 * lift : -0.12 + 0.19 * lift) * inAir
      const fold = (lead ? 1.08 : 1.06) * inAir
      // Counter-rotate the ankle while the knee compresses.
      l.top.rotateZ(sign * relax * (i === 0 ? 0.139 : 0.098))
      l.foot.rotateZ(-sign * relax * (i === 0 ? 0.139 : 0.098))
      l.arm.rotateZ(sign * relax * (i === 0 ? 0.135 : 0.065))
      l.arm.rotateX(sign * 0.052 * relax)
      l.top.rotateX(0.47 * bend + tuck - 0.089 * relax)
      l.mid.rotateX(-0.86 * bend - fold + 0.16 * relax)
      l.foot.rotateX(0.39 * bend + 0.17 * inAir - 0.071 * relax)
      l.arm.rotateZ(-sign * (0.13 * bend + 0.32 * inAir + 0.14 * Math.abs(s.turn)))
      l.arm.rotateX((lead ? -0.55 : 0.96) * inAir - 0.27 * prep + 0.17 * shock)
      l.hand.rotateY(-sign * (lead ? 0.21 : 0.46) * inAir)
    }
    const blink = 1 - ease(Math.abs(((s.seconds + 1.57) % 3.87) - 0.091) / 0.091)
    if (!life) for (const o of faces) o.morphTargetInfluences[o.morphTargetDictionary.blink] = blink
    group.rotation.y = s.yaw
    group.position.y = 0
    root.position.y = preset.floor
    group.updateMatrixWorld(true)
    // In these two walk clips the advancing shoe skims the ground before
    // heel strike. Clear the floor until the leg has finished its forward arc.
    if (preset !== presets.j) {
      const rise = ease(s.walk / 0.31) * (1 - ease((s.walk - 0.57) / 0.34))
      if (s.starting && rise > 0) soles[1].lift(legs[1], rise * 0.065 * (1 - inAir))
      const lift = ride * (1 - s.run)
      for (let i = 0; i < 2; i++) {
        const f = (s.phase + 0.5 * i) % 1
        const u = (f - (id === 'c' ? 0.825 : 0.84)) / 0.112
        const clearance = 0.052 * (1 - ease(Math.abs(u))) * lift
        if (clearance > 0.0001) soles[i].lift(legs[i], clearance)
      }
    }
    const left = soles[0].sample(),
      right = soles[1].sample(),
      gap = Math.min(left, right)
    // Keep the contact through maximum compression, even if the underlying
    // run loop has already started its next flight phase.
    const approach =
      s.jump < 0 ? 0 : land < 0 ? ease(s.jump / anticipation) : 1 - ease((land - 0.085) / 0.105)
    const allowFlight = ease((ride * s.run - 0.52) / 0.48) * (1 - bend) * (1 - approach)
    // The shoes lift with the jump pose. Suppress only unintended ground
    // penetration, not bent knees or the airborne part of a running stride.
    const align = 0.00245 - gap
    root.position.y += align > 0 ? align : align * (1 - Math.max(inAir, allowFlight))
    group.position.y = s.height
    const y = root.position.y - preset.floor + s.height
    group.updateMatrixWorld(true)
    for (let i = 0; i < 2; i++) s.soleHeights[i] = soles[i].plant(legs[i], y, s.turn, dt)
    life?.update(dt, {
      velocity: glance,
      target: attention() ? toward : null,
      mood: inAir > 0.3 ? 'surprised' : s.run > 0.4 || bend > 0.5 ? 'effort' : 'fun',
      moodWeight: inAir > 0.3 ? 0.3 : s.run > 0.4 || bend > 0.5 ? 0.22 : 0.18,
    })
    airFlow.copy(velocity).multiplyScalar(-1)
    if (s.height > 0) airFlow.y = 10.8 * (lift - 0.5) * flight
    physics.update(dt, airFlow)
    visibility(active)
  }
  reset()
  return {
    group,
    root,
    physics,
    life,
    state,
    step,
    reset,
    legs,
    visibility,
    dispose() {
      visibility(true)
      physics.dispose()
      life?.restore()
      mixer.stopAllAction()
      mixer.uncacheRoot(root)
      group.remove(root)
    },
  }
}
