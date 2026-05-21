// US Navy formula for body fat estimation
// Male: 86.010 × log10(waist - neck) - 70.041 × log10(height) + 36.76
// Female: 163.205 × log10(waist + hip - neck) - 97.684 × log10(height) - 78.387

export function navyBodyFat(params: {
  waist_in: number;
  neck_in: number;
  height_in: number;
  gender?: "male" | "female";
  hip_in?: number;
}): number | null {
  const { waist_in, neck_in, height_in, gender = "male", hip_in } = params;
  if (!waist_in || !neck_in || !height_in) return null;
  if (waist_in <= neck_in) return null;

  if (gender === "male") {
    const bf = 86.010 * Math.log10(waist_in - neck_in) - 70.041 * Math.log10(height_in) + 36.76;
    return Math.max(3, Math.round(bf * 10) / 10);
  } else {
    if (!hip_in) return null;
    const bf = 163.205 * Math.log10(waist_in + hip_in - neck_in) - 97.684 * Math.log10(height_in) - 78.387;
    return Math.max(8, Math.round(bf * 10) / 10);
  }
}

// FFMI = (lean_mass_kg / height_m^2) — normalized: FFMI + 6.1 × (1.8 - height_m)
export function calculateFFMI(weight_lb: number, height_in: number, body_fat_pct: number): number | null {
  if (!weight_lb || !height_in || !body_fat_pct) return null;
  const weight_kg = weight_lb * 0.453592;
  const height_m = height_in * 0.0254;
  const lean_mass_kg = weight_kg * (1 - body_fat_pct / 100);
  const ffmi = lean_mass_kg / (height_m * height_m);
  const normalized = ffmi + 6.1 * (1.8 - height_m);
  return Math.round(normalized * 10) / 10;
}
