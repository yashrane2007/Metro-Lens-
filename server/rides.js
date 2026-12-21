// Google splits a walk into turn-by-turn steps. Apply the cutoff to the full walk.
export function planRides(steps) {
  const segments = [];
  let ridePaise = 0,
    walkingMeters = 0;
  for (let i = 0; i < steps.length;) {
    if (steps[i].mode !== "WALK") {
      segments.push(steps[i++]);
      continue;
    }
    const first = i;
    let distanceMeters = 0;
    while (i < steps.length && steps[i].mode === "WALK") {
      distanceMeters += steps[i++].distanceMeters;
    }
    if (distanceMeters <= 1000) {
      walkingMeters += distanceMeters;
      segments.push(...steps.slice(first, i));
      continue;
    }
    const farePaise = Math.round((distanceMeters * 19) / 10);
    ridePaise += farePaise;
    segments.push({
      mode: "RIDE",
      distanceMeters,
      farePaise,
      start: steps[first].start,
      end: steps[i - 1].end,
      from: steps[first - 1]?.to || (first === 0 ? "Start" : "Pickup"),
      to: steps[i]?.from || (i === steps.length ? "Destination" : "Drop-off"),
    });
  }
  return { segments, ridePaise, walkingMeters };
}
