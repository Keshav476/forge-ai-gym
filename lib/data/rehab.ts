import type { RehabProtocol } from "@shared/domain";

/**
 * Rehab protocols. Educational, evidence-informed programming: isometrics to settle symptoms,
 * slow eccentrics and heavy-slow resistance to rebuild capacity, then progressive return to load.
 * Not medical advice; each protocol carries red flags and a return-to-training rule.
 */
export const REHAB_PROTOCOLS: RehabProtocol[] = [
  {
    id: "rotator-cuff",
    name: "Rotator cuff / shoulder impingement",
    area: "Shoulder",
    summary:
      "Load-tolerant rehab for anterolateral shoulder pain: settle irritation with isometrics, rebuild cuff and scapular control, then return to pressing overhead.",
    typicalWeeks: "8–12 weeks",
    frequency: "4–5 short sessions per week",
    phases: [
      {
        id: "rc-1",
        name: "Phase 1 · Settle",
        weeks: "Week 1–2",
        goals: ["Keep pain ≤3/10", "Restore pain-free range", "Re-establish cuff activation"],
        exercises: [
          { name: "Isometric external rotation (band or wall)", dose: "5 × 30–45 s at ~30% effort, 30 s rest", note: "Elbow at 90°, no shrug." },
          { name: "Scapular retraction", dose: "3 × 12 slow", note: "Squeeze shoulder blades down and back." },
          { name: "Pendulum swings", dose: "2 × 30 s each direction" },
          { name: "Pain-free wall slides", dose: "2 × 10" },
        ],
        criteria: ["Pain ≤3/10 during and after", "Sleeping pain reduced", "Full pain-free passive range"],
      },
      {
        id: "rc-2",
        name: "Phase 2 · Build capacity",
        weeks: "Week 3–6",
        goals: ["Cuff endurance", "Scapular upward rotation", "Tolerate light pressing"],
        exercises: [
          { name: "Banded external rotation", dose: "3 × 15 each side" },
          { name: "Side-lying external rotation", dose: "3 × 12 each side, 3 s down" },
          { name: "Prone Y and T raises", dose: "3 × 10 each" },
          { name: "Push-up plus", dose: "3 × 12" },
          { name: "Face pull (light)", dose: "3 × 15", exerciseId: "Face_Pull" },
        ],
        criteria: ["No pain with daily overhead reach", "Banded ER 3 × 15 pain-free", "Push-up plus without symptoms"],
      },
      {
        id: "rc-3",
        name: "Phase 3 · Load",
        weeks: "Week 7–12",
        goals: ["Cuff strength near 80% of other side", "Overhead pressing tolerance", "Return to bench"],
        exercises: [
          { name: "Cable external rotation", dose: "3 × 12 heavy-slow" },
          { name: "Landmine or neutral-grip press", dose: "3 × 8" },
          { name: "Overhead press (pain-free range)", dose: "3 × 8 @ RPE 7", exerciseId: "Barbell_Shoulder_Press" },
          { name: "Face pull", dose: "3 × 15", exerciseId: "Face_Pull" },
          { name: "Single-arm carry", dose: "3 × 30 m" },
        ],
        criteria: ["Pain ≤2/10 with pressing", "No night pain", "Overhead press ≥70% of pre-injury load"],
      },
      {
        id: "rc-4",
        name: "Phase 4 · Return",
        weeks: "Week 12+",
        goals: ["Full training with load management", "Cuff work as maintenance 2×/week"],
        exercises: [
          { name: "Bench press progression", dose: "3 × 5–8, add 2.5 kg per week if pain-free", exerciseId: "Barbell_Bench_Press_-_Medium_Grip" },
          { name: "Overhead press", dose: "3 × 6–8", exerciseId: "Barbell_Shoulder_Press" },
          { name: "Pull-up", dose: "3 × 6–10", exerciseId: "Pullups" },
          { name: "Cuff maintenance", dose: "2 × 15 external rotation, twice weekly" },
        ],
        criteria: ["Pain-free training for 4 weeks", "Symmetrical cuff strength within 10%"],
      },
    ],
    redFlags: ["Pain after a fall or impact", "Weakness you cannot explain", "Numbness, tingling or loss of grip", "Night pain that keeps worsening"],
    returnToTraining:
      "Return to pressing when pain is ≤2/10 during and settles within 24 hours, and cuff strength is within 10% of the other side. Add load weekly, not per session.",
  },
  {
    id: "low-back",
    name: "Non-specific low back pain",
    area: "Lower back",
    summary:
      "Movement-first rehab for mechanical low back pain: keep walking, build trunk and hip capacity, then reload the hinge.",
    typicalWeeks: "6–10 weeks",
    frequency: "Daily walking + 3–4 strength sessions",
    phases: [
      {
        id: "lb-1",
        name: "Phase 1 · Move",
        weeks: "Week 1–2",
        goals: ["Reduce fear of movement", "Restore gentle range", "Maintain activity"],
        exercises: [
          { name: "Walking", dose: "10–20 min, 1–2× daily" },
          { name: "Cat–camel", dose: "2 × 10 slow" },
          { name: "Pelvic tilt", dose: "2 × 10" },
          { name: "Diaphragmatic breathing", dose: "5 min" },
        ],
        criteria: ["Pain stable or improving", "Walking 20 min without flare", "Sleeping better"],
      },
      {
        id: "lb-2",
        name: "Phase 2 · Control",
        weeks: "Week 3–6",
        goals: ["Anti-extension and anti-rotation control", "Hip extension strength"],
        exercises: [
          { name: "Dead bug", dose: "3 × 8 each side" },
          { name: "Bird dog", dose: "3 × 8 each side" },
          { name: "Glute bridge", dose: "3 × 12", exerciseId: "Butt_Lift_Bridge" },
          { name: "Side plank", dose: "3 × 20 s each side" },
        ],
        criteria: ["Dead bug and bird dog without pain", "Sitting tolerance improved", "No morning stiffness beyond 30 min"],
      },
      {
        id: "lb-3",
        name: "Phase 3 · Reload",
        weeks: "Week 7–10",
        goals: ["Hinge with load", "Squat with load", "Carry tolerance"],
        exercises: [
          { name: "Hip hinge drill", dose: "3 × 8 with dowel" },
          { name: "Deadlift (light)", dose: "3 × 8", exerciseId: "Barbell_Deadlift" },
          { name: "Goblet squat", dose: "3 × 8", exerciseId: "Goblet_Squat" },
          { name: "Farmer carry", dose: "3 × 30 m" },
        ],
        criteria: ["Deadlift 50% bodyweight for 8 reps pain-free", "No flare lasting more than 24 h"],
      },
      {
        id: "lb-4",
        name: "Phase 4 · Return",
        weeks: "Week 10+",
        goals: ["Return to squat and deadlift", "Weekly load management plan"],
        exercises: [
          { name: "Deadlift progression", dose: "3 × 5, +5 kg per week", exerciseId: "Barbell_Deadlift" },
          { name: "Squat progression", dose: "3 × 6, +2.5 kg per week", exerciseId: "Barbell_Squat" },
          { name: "Core maintenance", dose: "2 × week: plank, bird dog, carry" },
        ],
        criteria: ["Symptom-free training for 3 consecutive weeks", "No fear-avoidance with hinge patterns"],
      },
    ],
    redFlags: ["Loss of bladder or bowel control", "Saddle numbness", "Progressive weakness in the legs", "Unexplained weight loss or fever"],
    returnToTraining:
      "Use a 24-hour rule: if pain settles within 24 hours, the load was acceptable. Increase weekly volume by no more than 10–20%.",
  },
  {
    id: "knee-pfps",
    name: "Patellofemoral pain",
    area: "Knee",
    summary:
      "Front-of-knee pain rehab: build quad and hip capacity through pain-free ranges, then progress to running and jumping.",
    typicalWeeks: "8–12 weeks",
    frequency: "3–4 sessions per week",
    phases: [
      {
        id: "pf-1",
        name: "Phase 1 · Isometrics",
        weeks: "Week 1–2",
        goals: ["Pain ≤3/10", "Quad activation without irritation"],
        exercises: [
          { name: "Wall sit isometric", dose: "5 × 30–45 s, 60° knee" },
          { name: "Straight leg raise", dose: "3 × 12" },
          { name: "Glute bridge", dose: "3 × 12", exerciseId: "Butt_Lift_Bridge" },
          { name: "Low step-down (10 cm)", dose: "2 × 10" },
        ],
        criteria: ["Wall sit pain-free", "Stairs easier", "No swelling after sessions"],
      },
      {
        id: "pf-2",
        name: "Phase 2 · Strength",
        weeks: "Week 3–6",
        goals: ["Quad and glute strength", "Tolerate knee flexion under load"],
        exercises: [
          { name: "Spanish squat", dose: "3 × 8, 3 s down" },
          { name: "Leg press", dose: "3 × 10", exerciseId: "Leg_Press" },
          { name: "Hip abduction", dose: "3 × 15" },
          { name: "Calf raise", dose: "3 × 15" },
        ],
        criteria: ["Leg press ≥1.2× bodyweight for 10", "Pain ≤2/10 during training"],
      },
      {
        id: "pf-3",
        name: "Phase 3 · Load",
        weeks: "Week 7–10",
        goals: ["Single-leg strength", "Running tolerance"],
        exercises: [
          { name: "Split squat", dose: "3 × 8 each side", exerciseId: "Split_Squat_with_Dumbbells" },
          { name: "Step-down 20 cm", dose: "3 × 8, slow" },
          { name: "Running progression", dose: "Walk 1 min / run 1 min × 10" },
          { name: "Squat", dose: "3 × 8", exerciseId: "Barbell_Squat" },
        ],
        criteria: ["Single-leg squat to 60° without pain", "Run 20 min continuously"],
      },
      {
        id: "pf-4",
        name: "Phase 4 · Return",
        weeks: "Week 10+",
        goals: ["Jump and change direction", "Full training"],
        exercises: [
          { name: "Pogo hops", dose: "3 × 20 s" },
          { name: "Lateral hop and stick", dose: "3 × 6 each side" },
          { name: "Depth drop", dose: "3 × 5" },
        ],
        criteria: ["Hop tests within 90% of other leg", "No pain for 2 weeks of full training"],
      },
    ],
    redFlags: ["Locking or giving way", "Large swelling after activity", "Pain at rest that wakes you", "Unable to bear weight"],
    returnToTraining:
      "Progress load when pain stays ≤3/10 during and settles within 24 hours. Keep total weekly running volume increases under 10%.",
  },
  {
    id: "achilles",
    name: "Achilles tendinopathy",
    area: "Ankle",
    summary:
      "Progressive loading for mid-portion Achilles pain: isometrics, then heavy-slow and eccentric calf work, then plyometrics.",
    typicalWeeks: "12–16 weeks",
    frequency: "4–5 sessions per week",
    phases: [
      {
        id: "at-1",
        name: "Phase 1 · Isometrics",
        weeks: "Week 1–2",
        goals: ["Settle morning stiffness", "Maintain calf strength"],
        exercises: [
          { name: "Isometric calf hold (both legs)", dose: "5 × 45 s at 30% effort" },
          { name: "Double-leg heel raise", dose: "3 × 15 slow" },
          { name: "Pain-free walking", dose: "20–30 min daily" },
        ],
        criteria: ["Morning stiffness <15 min", "Walk without a limp"],
      },
      {
        id: "at-2",
        name: "Phase 2 · Eccentric",
        weeks: "Week 3–6",
        goals: ["Tendon capacity", "Single-leg tolerance"],
        exercises: [
          { name: "Eccentric heel drop (straight knee)", dose: "3 × 15, 3 s down" },
          { name: "Eccentric heel drop (bent knee)", dose: "3 × 12" },
          { name: "Seated calf raise", dose: "3 × 12" },
        ],
        criteria: ["Single-leg heel raise 10 reps", "Pain ≤3/10 during loading"],
      },
      {
        id: "at-3",
        name: "Phase 3 · Heavy slow",
        weeks: "Week 7–12",
        goals: ["Heavy-slow resistance", "Hop tolerance"],
        exercises: [
          { name: "Heavy slow calf raise", dose: "4 × 6, 4 s down", exerciseId: "Calf_Raise_On_A_Dumbbell" },
          { name: "Single-leg heel raise", dose: "3 × 12" },
          { name: "Pogo hops", dose: "3 × 20 s" },
        ],
        criteria: ["Single-leg heel raise 20 reps", "Hopping pain-free"],
      },
      {
        id: "at-4",
        name: "Phase 4 · Return",
        weeks: "Week 12+",
        goals: ["Running and jumping", "Maintenance loading"],
        exercises: [
          { name: "Run/walk intervals", dose: "1 min run / 1 min walk × 10" },
          { name: "Jump rope", dose: "3 × 60 s" },
          { name: "Calf maintenance", dose: "3 × 12, twice weekly" },
        ],
        criteria: ["30 min continuous run without flare", "Symmetric calf endurance"],
      },
    ],
    redFlags: ["Sudden pop with weakness (possible rupture)", "Unable to push off", "Significant swelling or heat", "Pain at rest that is worsening"],
    returnToTraining:
      "Tendons respond to load, not rest. Keep loading into mild pain (≤3/10) that settles within 24 hours; avoid complete rest beyond a few days.",
  },
  {
    id: "tennis-elbow",
    name: "Lateral elbow tendinopathy",
    area: "Elbow",
    summary:
      "Grip-related outer elbow pain: isometrics, eccentric wrist extension, then grip endurance and pulling.",
    typicalWeeks: "8–12 weeks",
    frequency: "4 sessions per week",
    phases: [
      {
        id: "te-1",
        name: "Phase 1 · Isometrics",
        weeks: "Week 1–2",
        goals: ["Settle pain", "Keep using the arm within tolerance"],
        exercises: [
          { name: "Isometric wrist extension", dose: "5 × 30–45 s at 30% effort" },
          { name: "Wrist extensor stretch", dose: "3 × 30 s" },
          { name: "Light grip holds", dose: "3 × 20 s" },
        ],
        criteria: ["Pain ≤3/10 with daily tasks", "No pain at rest"],
      },
      {
        id: "te-2",
        name: "Phase 2 · Eccentric",
        weeks: "Week 3–6",
        goals: ["Extensor capacity", "Grip endurance"],
        exercises: [
          { name: "Eccentric wrist extension", dose: "3 × 15, 3 s down" },
          { name: "Pronation / supination", dose: "3 × 12 each" },
          { name: "Towel grip squeeze", dose: "3 × 10 × 5 s" },
        ],
        criteria: ["Pain-free typing and lifting", "Grip 80% of other side"],
      },
      {
        id: "te-3",
        name: "Phase 3 · Load",
        weeks: "Week 7–10",
        goals: ["Pull with load", "Return to rows and pull-ups"],
        exercises: [
          { name: "Row progression", dose: "3 × 8", exerciseId: "Bent_Over_Barbell_Row" },
          { name: "Pull-up (neutral grip)", dose: "3 × 5–8", exerciseId: "Pullups" },
          { name: "Hammer curl", dose: "3 × 10", exerciseId: "Hammer_Curls" },
        ],
        criteria: ["Pulling pain-free for 2 weeks", "Grip strength within 10%"],
      },
    ],
    redFlags: ["Numbness or tingling into the hand", "Neck-related arm pain", "Sudden weakness after injury"],
    returnToTraining:
      "Keep the forearm loaded. Use a pain-monitoring model: ≤3/10 during exercise, settling by the next morning.",
  },
  {
    id: "ankle-sprain",
    name: "Lateral ankle sprain",
    area: "Ankle",
    summary:
      "Structured reloading after an inversion sprain: restore range, build peroneal and calf strength, then balance and hop.",
    typicalWeeks: "4–8 weeks",
    frequency: "Daily early, then 3–4×/week",
    phases: [
      {
        id: "as-1",
        name: "Phase 1 · Protect & move",
        weeks: "Day 1–7",
        goals: ["Reduce swelling", "Restore range", "Bear weight"],
        exercises: [
          { name: "Ankle pumps", dose: "3 × 20" },
          { name: "Ankle alphabet", dose: "2 × through the alphabet" },
          { name: "Weight shift", dose: "3 × 30 s" },
        ],
        criteria: ["Swelling reducing", "Walking with minimal limp"],
      },
      {
        id: "as-2",
        name: "Phase 2 · Strength",
        weeks: "Week 2–4",
        goals: ["Peroneal strength", "Single-leg balance"],
        exercises: [
          { name: "Banded eversion", dose: "3 × 15" },
          { name: "Calf raise", dose: "3 × 15", exerciseId: "Calf_Raise_On_A_Dumbbell" },
          { name: "Single-leg balance", dose: "3 × 30 s" },
          { name: "Heel walk", dose: "3 × 20 m" },
        ],
        criteria: ["Balance 30 s eyes open", "Calf raise 20 reps"],
      },
      {
        id: "as-3",
        name: "Phase 3 · Power",
        weeks: "Week 4–8",
        goals: ["Hop and land", "Change direction"],
        exercises: [
          { name: "Hop and stick", dose: "3 × 6 each leg" },
          { name: "Lateral hop", dose: "3 × 8 each side" },
          { name: "Balance eyes closed", dose: "3 × 20 s" },
        ],
        criteria: ["Hop tests within 90% of other side", "No giving way"],
      },
    ],
    redFlags: ["Unable to bear weight 4 steps", "Bone tenderness over the malleoli", "Severe swelling within hours", "Numbness in the foot"],
    returnToTraining:
      "Return to sport only after hopping and cutting without pain or instability, and ideally with an external support for the first 4–6 weeks.",
  },
  {
    id: "hamstring-strain",
    name: "Hamstring strain",
    area: "Hamstring",
    summary:
      "Rehab for a grade I–II hamstring strain: isometrics, bridge and curl strength, then Nordic and sprint exposure.",
    typicalWeeks: "4–8 weeks",
    frequency: "4 sessions per week",
    phases: [
      {
        id: "hs-1",
        name: "Phase 1 · Isometrics",
        weeks: "Day 1–7",
        goals: ["Pain-free walk", "Isometric tolerance"],
        exercises: [
          { name: "Isometric hamstring (heel dig)", dose: "5 × 30 s at 30% effort" },
          { name: "Gentle range of motion", dose: "2 × 10" },
          { name: "Walk", dose: "15–20 min daily" },
        ],
        criteria: ["Walking normally", "No pain with gentle contraction"],
      },
      {
        id: "hs-2",
        name: "Phase 2 · Strength",
        weeks: "Week 2–4",
        goals: ["Bridge and curl strength", "Eccentric tolerance"],
        exercises: [
          { name: "Glute bridge", dose: "3 × 12", exerciseId: "Butt_Lift_Bridge" },
          { name: "Leg curl", dose: "3 × 10", exerciseId: "Lying_Leg_Curls" },
          { name: "Nordic negative", dose: "3 × 5, 4 s down" },
        ],
        criteria: ["Bridge 15 reps", "Nordic negative without pain"],
      },
      {
        id: "hs-3",
        name: "Phase 3 · Speed",
        weeks: "Week 4–6",
        goals: ["Heavy eccentric", "Running exposure"],
        exercises: [
          { name: "Nordic curl", dose: "3 × 5" },
          { name: "Romanian deadlift", dose: "3 × 8", exerciseId: "Romanian_Deadlift" },
          { name: "Stride progression", dose: "6 × 60 m at 70–90%" },
        ],
        criteria: ["Sprint 80% without pain", "Symmetrical hamstring strength"],
      },
      {
        id: "hs-4",
        name: "Phase 4 · Return",
        weeks: "Week 6+",
        goals: ["Max velocity", "Re-injury prevention"],
        exercises: [
          { name: "Sprint progression", dose: "4 × 30 m at 95–100%" },
          { name: "Nordic maintenance", dose: "2 × 5, twice weekly" },
        ],
        criteria: ["Full-speed running pain-free", "No tightness the next day"],
      },
    ],
    redFlags: ["A pop with immediate weakness", "Large bruising", "Cannot walk without pain", "Pain behind the knee with swelling"],
    returnToTraining:
      "Hamstrings need speed exposure before return: build to near-maximal sprinting. Keep Nordic curls twice weekly for at least 3 months.",
  },
  {
    id: "acl-return",
    name: "ACL reconstruction return to sport",
    area: "Knee",
    summary:
      "Milestone-based return pathway after ACL reconstruction, run alongside your surgeon and physiotherapist. Strength symmetry gates every stage.",
    typicalWeeks: "9–12 months",
    frequency: "2–3 supervised sessions plus daily home work",
    phases: [
      {
        id: "acl-1",
        name: "Phase 1 · Early (protected)",
        weeks: "Week 0–6 post-op",
        goals: ["Full extension", "Quad activation", "Minimal swelling"],
        exercises: [
          { name: "Quad set", dose: "3 × 10 × 5 s" },
          { name: "Straight leg raise", dose: "3 × 10" },
          { name: "Patellar mobilisation", dose: "2 × 60 s" },
          { name: "Stationary bike (range permitting)", dose: "10–15 min" },
        ],
        criteria: ["Full passive extension", "Straight leg raise without lag", "Swelling controlled"],
      },
      {
        id: "acl-2",
        name: "Phase 2 · Strength base",
        weeks: "Week 6–12",
        goals: ["Closed-chain strength", "Normal gait", "Balance"],
        exercises: [
          { name: "Leg press", dose: "3 × 10", exerciseId: "Leg_Press" },
          { name: "Bike", dose: "20 min" },
          { name: "Single-leg balance", dose: "3 × 30 s" },
          { name: "Step-up", dose: "3 × 10" },
        ],
        criteria: ["Quad strength ≥70% of other side", "No swelling after training"],
      },
      {
        id: "acl-3",
        name: "Phase 3 · Build",
        weeks: "Month 3–6",
        goals: ["Single-leg strength", "Hamstring capacity", "Jump preparation"],
        exercises: [
          { name: "Split squat", dose: "3 × 8 each side", exerciseId: "Split_Squat_with_Dumbbells" },
          { name: "Step-down", dose: "3 × 8" },
          { name: "Nordic negative", dose: "3 × 5" },
          { name: "Leg press", dose: "4 × 8", exerciseId: "Leg_Press" },
        ],
        criteria: ["Quad and hamstring ≥80% of other side", "Hop tests ≥80%"],
      },
      {
        id: "acl-4",
        name: "Phase 4 · Power",
        weeks: "Month 6–9",
        goals: ["Plyometrics", "Change of direction", "Strength ≥90%"],
        exercises: [
          { name: "Pogo hops", dose: "3 × 20 s" },
          { name: "Lateral hop and stick", dose: "3 × 6" },
          { name: "Depth drop", dose: "3 × 5" },
          { name: "Squat", dose: "3 × 6", exerciseId: "Barbell_Squat" },
        ],
        criteria: ["Strength symmetry ≥90%", "Hop battery ≥90%", "No apprehension with cutting"],
      },
      {
        id: "acl-5",
        name: "Phase 5 · Return to sport",
        weeks: "Month 9–12",
        goals: ["Sport-specific loading", "Pass return-to-sport testing", "Maintain prevention work"],
        exercises: [
          { name: "Cutting drills", dose: "4 × 30 s at 70–90%" },
          { name: "Sprint progression", dose: "4 × 30 m" },
          { name: "Nordic maintenance", dose: "2 × 5, twice weekly" },
        ],
        criteria: ["Cleared by surgeon and physio", "Full return-to-sport test passed", "No swelling after sport"],
      },
    ],
    redFlags: ["Giving way or instability", "Locking or catching", "New swelling after activity", "Fever or wound problems"],
    returnToTraining:
      "Do not return to pivoting sport before 9 months and only after passing strength (≥90% symmetry) and hop tests. Re-injury risk stays elevated for 2 years.",
  },
];

export const getProtocol = (id: string): RehabProtocol | undefined =>
  REHAB_PROTOCOLS.find((protocol) => protocol.id === id);
