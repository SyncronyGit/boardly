import { useState } from "react";
import { byId } from "./content";
import { ChevronRight } from "lucide-react";

const sheets: Record<string, [string, string][]> = {
  M1: [["HCF × LCM = a × b", "For two positive integers a and b."]],
  M2: [
    ["α + β = −b/a", "Sum of the zeroes of ax² + bx + c, where a ≠ 0."],
    ["αβ = c/a", "Product of the zeroes."],
  ],
  M3: [
    [
      "a₁/a₂ ≠ b₁/b₂",
      "One solution for a₁x + b₁y + c₁ = 0 and a₂x + b₂y + c₂ = 0. Use ratios only when denominators are non-zero.",
    ],
    [
      "a₁/a₂ = b₁/b₂ ≠ c₁/c₂",
      "Parallel lines give no solution. If all three ratios are equal, the lines coincide.",
    ],
  ],
  M4: [
    [
      "D = b² − 4ac",
      "For ax² + bx + c = 0, a ≠ 0. Positive D gives two distinct real roots, zero gives equal roots and negative D gives no real roots.",
    ],
    ["x = (−b ± √D) / (2a)", "Substitute the discriminant before simplifying."],
  ],
  M5: [
    ["aₙ = a + (n − 1)d", "First term a and common difference d."],
    [
      "Sₙ = n[2a + (n − 1)d] / 2",
      "Equivalently, n times the average of the first and last terms.",
    ],
  ],
  M6: [
    [
      "DE ∥ BC  ⇒  AD/DB = AE/EC",
      "In triangle ABC with D on AB and E on AC. The converse also holds.",
    ],
  ],
  M7: [
    ["d = √((x₂ − x₁)² + (y₂ − y₁)²)", "Distance between two points."],
    [
      "((mx₂ + nx₁)/(m+n), (my₂ + ny₁)/(m+n))",
      "Internal division in the ratio AP : PB = m : n. Use 1 : 1 for the midpoint.",
    ],
  ],
  M8: [
    [
      "sin θ = opposite / hypotenuse",
      "In a right triangle, cos θ = adjacent / hypotenuse and tan θ = sin θ / cos θ.",
    ],
    [
      "sin² θ + cos² θ = 1",
      "Also 1 + tan² θ = sec² θ and 1 + cot² θ = cosec² θ where defined.",
    ],
    [
      "sin θ = 0, ½, √2/2, √3/2, 1",
      "For 0°, 30°, 45°, 60°, 90° in order. Reverse the list for cos θ.",
    ],
  ],
  M9: [
    [
      "h = d tan θ",
      "Height above eye level for horizontal distance d and angle of elevation θ. Add the observer’s eye height for total height.",
    ],
  ],
  M10: [
    [
      "PA = PB",
      "Tangents from the same external point P have equal lengths. The radius meets each tangent at 90°.",
    ],
  ],
  M11: [
    ["C = 2πr     A = πr²", "Circumference and area of a circle."],
    [
      "Arc = (θ/360°) × 2πr",
      "Sector area = (θ/360°) × πr². For a minor segment, subtract the area of the triangle.",
    ],
  ],
  M12: [
    [
      "Cylinder  V = πr²h",
      "Curved surface area = 2πrh. Add 2πr² for both ends.",
    ],
    ["Cone  V = πr²h/3", "Curved surface area = πrℓ, where ℓ = √(r² + h²)."],
    [
      "Sphere  V = 4πr³/3",
      "Surface area = 4πr². A hemisphere has half the volume and total surface area 3πr².",
    ],
    ["Cuboid  V = lbh", "Surface area = 2(lb + bh + hl)."],
  ],
  M13: [
    ["Mean = Σ(fᵢxᵢ) / Σfᵢ", "Use class midpoints xᵢ and frequencies fᵢ."],
    [
      "Median = l + [(N/2 − cf)/f]h",
      "l and h are the lower boundary and width of the median class. N is total frequency, cf the cumulative frequency before it and f its frequency.",
    ],
    [
      "Mode = l + [(f₁ − f₀)/(2f₁ − f₀ − f₂)]h",
      "For the modal class use its lower boundary l, width h and frequency f₁. The adjacent frequencies are f₀ before and f₂ after.",
    ],
  ],
  M14: [
    [
      "P(E) = favourable outcomes / total outcomes",
      "For equally likely outcomes. P(not E) = 1 − P(E).",
    ],
  ],
  S2: [
    [
      "pH < 7, pH = 7, pH > 7",
      "Acidic, neutral and basic aqueous solutions respectively at 25 °C.",
    ],
    [
      "Acid + metal carbonate → salt + CO₂ + H₂O",
      "Acid + base → salt + water in a typical neutralisation.",
    ],
  ],
  S4: [
    [
      "CₙH₂ₙ₊₂, CₙH₂ₙ, CₙH₂ₙ₋₂",
      "Open-chain alkanes, alkenes with one double bond and alkynes with one triple bond, respectively.",
    ],
  ],
  S5: [
    [
      "6CO₂ + 6H₂O → C₆H₁₂O₆ + 6O₂",
      "Net photosynthesis in the presence of sunlight and chlorophyll.",
    ],
  ],
  S9: [
    [
      "1/f = 1/v + 1/u",
      "Spherical mirrors. Magnification m = −v/u = hᵢ/hₒ and f = R/2.",
    ],
    [
      "1/f = 1/v − 1/u",
      "Thin lenses. Magnification m = v/u = hᵢ/hₒ. Use Cartesian signs for both lenses and mirrors.",
    ],
    [
      "n = c/v",
      "Absolute refractive index. Here v is the speed of light in the medium. Snell’s law gives n₁ sin i = n₂ sin r.",
    ],
  ],
  S10: [
    [
      "P = 1/f",
      "Lens power in dioptres for focal length in metres. A diverging lens has negative power.",
    ],
  ],
  S11: [
    [
      "I = Q/t     V = W/Q",
      "Current in amperes and potential difference in volts. Q is charge in coulombs.",
    ],
    [
      "V = IR     R = ρL/A",
      "Ohm’s law at constant temperature. Resistance for a uniform wire, ρ is resistivity, L length and A cross-sectional area.",
    ],
    ["Rₛ = R₁ + R₂ + …", "In parallel, 1/Rₚ = 1/R₁ + 1/R₂ + …"],
    [
      "P = VI = I²R = V²/R",
      "For a resistor. Heat produced H = I²Rt. Electrical energy E = Pt and 1 kWh = 3.6 × 10⁶ J.",
    ],
  ],
  S13: [
    [
      "Eₙ₊₁ ≈ 0.1Eₙ",
      "Roughly 10% of energy transfers to the next trophic level.",
    ],
  ],
};
export function Formula() {
  const [subject, set] = useState("Mathematics");
  const [query, search] = useState("");
  const matches = Object.entries(sheets).filter(
    ([id, rows]) =>
      byId(id).subject === subject &&
      [byId(id).title, ...rows.flat()]
        .join(" ")
        .toLowerCase()
        .includes(query.trim().toLowerCase()),
  );
  return (
    <div className="stack">
      <div className="segments">
        {["Mathematics", "Science"].map((s) => (
          <button
            key={s}
            aria-pressed={subject === s}
            onClick={() => {
              set(s);
              search("");
            }}
          >
            {s}
          </button>
        ))}
      </div>
      <label>
        Find a formula
        <input
          type="search"
          placeholder={
            subject === "Science" ? "Try current or lens" : "Try median or cone"
          }
          value={query}
          onChange={(e) => search(e.target.value)}
        />
      </label>
      {!matches.length && (
        <p role="status">
          No matches in {subject}. Try a chapter name or a shorter term.
        </p>
      )}
      <div className="sheetList" key={subject + query}>
        {matches.map(([id, rows]) => (
          <details key={id} open={!!query.trim() || undefined}>
            <summary>{byId(id).title}</summary>
            {rows.map(([formula, hint]) => (
              <div key={formula} className="formulaRow">
                <strong>{formula}</strong>
                <p>{hint}</p>
              </div>
            ))}
            <a className="back" href={"#/chapter/" + id}>
              Practise this chapter <ChevronRight size={16} />
            </a>
          </details>
        ))}
      </div>
    </div>
  );
}
