/* Focused reading: long-form study chapters per code (EC2 uses the calculators' Learn pages + Hebrew guide) */
(function (EC) {
  'use strict';
  const R = EC.READ = { ec8: [], ec0: [], ec1: [] };
  const add = (z, o) => R[z].push(o);

  /* ===================== EN 1998-1 + SI 413 ===================== */
  add('ec8', { id: 'philosophy', ico: '1', min: 6, title: 'The philosophy of seismic design', html: `
    <p>Earthquake design differs from all other load cases in one basic way: we deliberately design the structure for forces much <b>smaller</b> than those it would feel if it stayed elastic. A building designed elastically for the design earthquake in Israel would often need two to four times the strength actually provided. The difference is covered by <b>ductility</b>: the ability of chosen regions to yield and deform many times beyond first yield without losing strength.</p>
    <h2>Two performance requirements</h2>
    <p>EN 1998-1 §2.1 sets two requirements. The <b>no-collapse requirement</b> concerns the design seismic action (in Israel: 10% probability of exceedance in 50 years, a return period of about 475 years, modified by the importance factor). After this event the structure may be badly damaged but must keep its integrity and a residual load capacity. The <b>damage limitation requirement</b> concerns a more frequent event; non-structural elements must not suffer damage whose cost is out of proportion to the building. The Israeli NA sets this event at a 95-year return period, which is why the reduction factor ν is 0.4 to 0.5.</p>
    <div class="key">Strength is bought with force; ductility is bought with detailing. EN 1998 lets you trade one for the other through the behaviour factor q, and then demands that the detailing actually delivers the ductility you assumed.</div>
    <h2>Capacity design</h2>
    <p>Ductility is useful only if it occurs in the right places and in the right mode. Bending yielding of beams is stable and dissipative; shear failure, bar buckling, anchorage failure and column crushing are brittle. Capacity design orders the strengths of the elements so that the ductile mechanism forms first and everything else is designed for the forces that mechanism can develop, including overstrength (γ<sub>Rd</sub>).</p>
    <p>In practice this means three families of rules: strong columns–weak beams at the joints [[eq:4.29]]; shear of beams, columns and walls taken from the flexural capacities, not from the analysis [[eq:5.8]]; and confinement and anti-buckling detailing inside the critical regions [[eq:5.15]].</p>
    <h2>Ductility classes</h2>
    <p>EN 1998 offers DCL (low ductility, essentially EC2 design, only for low seismicity), DCM (medium) and DCH (high). The Israeli NA allows <b>DCM and DCH</b>. DCM uses q<sub>0</sub> = 3.0α<sub>u</sub>/α<sub>1</sub> for frames with relatively simple detailing; DCH allows 4.5α<sub>u</sub>/α<sub>1</sub> but adds stricter geometry, steel and joint rules.</p>
    <h2>Conceptual design (§4.2.1)</h2>
    <p>The cheapest seismic resistance is a good layout: structural simplicity, uniformity, symmetry and redundancy; bi-directional resistance and stiffness; torsional resistance (stiff elements on the perimeter); diaphragm action of floors; and adequate foundations tied together. Many failures in past earthquakes trace back to soft storeys, short columns and large eccentricities rather than to calculation errors.</p>
    {{tab:4.1}}` });

  add('ec8', { id: 'il-action', ico: '2', min: 8, title: 'The Israeli seismic action (SI 413)', html: `
    <p>The Israeli standard keeps the structure of EN 1998-1 but replaces §3.2 (seismic action) with a national spectrum based on uniform-hazard values. This is the part you will use on every project.</p>
    <h2>Step 1: site values</h2>
    <p>Annex D lists every settlement with three parameters for each of three hazard levels (10%, 5% and 2% probability of exceedance in 50 years): <b>Z</b>, the peak ground acceleration on rock; <b>S<sub>S</sub></b>, the spectral acceleration on rock at short periods; and <b>S<sub>1</sub></b>, the spectral acceleration on rock at a period of 1 s. The settlement lookup in the spectrum tool contains the full table.</p>
    <h2>Step 2: site class</h2>
    <p>The ground is classified A–F, mainly by the average shear-wave velocity of the top 30 m.</p>{{tab:IL3.1}}
    <p>Without soil data, class <b>E</b> is used. Class F (liquefiable, sensitive or very soft soils) needs a site-specific study. Buildings in a mapped amplification zone are shifted one class.</p>
    <h2>Step 3: site coefficients</h2>{{tab:IL3.2}}{{tab:IL3.3}}
    <p>Interpolate linearly between columns. Then {{eq:IL1}}{{eq:IL2}}</p>
    <h2>Step 4: the elastic spectrum</h2>
    <p>The corner periods are T<sub>B</sub> = 0.2S<sub>D1</sub>/S<sub>DS</sub> and T<sub>C</sub> = S<sub>D1</sub>/S<sub>DS</sub>; T<sub>D</sub> comes from the Annex G map.</p>
    {{eq:IL3.1}}{{eq:IL3.2}}{{eq:IL3.3}}{{eq:IL3.4}}
    <p>η corrects for damping other than 5%: {{eq:IL4}} Tall buildings (over 50 m) without thick perimeter walls must use ξ ≤ 3%.</p>
    <h2>Step 5: importance</h2>{{tab:IL4.3}}
    <div class="il">Classes א and ב also have to be checked for a rarer earthquake: for class א the spectrum from the 2%/50 y values divided by 1.4; for class ב the spectrum from the 5%/50 y values divided by 1.2. The more severe of the two spectra governs.</div>
    <h2>Step 6: the design spectrum</h2>{{eq:IL6.1}}{{eq:IL6.4}}
    <p>The design spectrum starts at 2/3 of PGA, is the elastic spectrum divided by q on the plateau and beyond, and never falls below 0.2Z·γ<sub>I</sub>. The vertical design spectrum is 2/3 of the horizontal elastic spectrum.</p>` });

  add('ec8', { id: 'analysis', ico: '3', min: 7, title: 'Structural analysis', html: `
    <h2>Model</h2>
    <p>The seismic mass is G + ψ<sub>E</sub>Q (ψ<sub>E</sub> = φψ<sub>2</sub>). For concrete, cracked stiffness may be taken as half the gross flexural and shear stiffness unless a more accurate analysis is made (§4.3.1(7)). Accidental eccentricity ±5% of the plan dimension is applied at each floor: {{eq:4.3}}</p>
    <h2>Lateral force method</h2>
    <p>Allowed when the building is regular in elevation and T<sub>1</sub> ≤ min(4T<sub>C</sub>; 2 s).</p>{{eq:4.5}}{{eq:4.6}}{{eq:4.11}}
    <p>The simplified torsion factor for symmetric buildings is {{eq:4.12}}</p>
    <h2>Modal response spectrum analysis</h2>
    <p>The reference method. Include all modes with effective mass ≥ 5% and enough modes to reach 90% of the total mass. Combine modal responses with SRSS when modes are well separated (T<sub>j</sub> ≤ 0.9T<sub>i</sub>), otherwise CQC. Combine the two horizontal directions with SRSS or the 100%/30% rule.</p>
    <h2>Non-linear methods</h2>
    <p>Pushover (Annex B) gives the target displacement from the capacity curve of an equivalent single-degree-of-freedom system; time-history analysis is used for special structures.</p>{{eq:B.1}}
    <h2>Displacements</h2>{{eq:4.23}}
    <p>Displacements from a linear analysis with the design spectrum are multiplied by q<sub>d</sub> (normally = q).</p>` });

  add('ec8', { id: 'q-ductility', ico: '4', min: 6, title: 'Behaviour factor and ductility', html: `
    {{tab:5.1}}
    <p>The structural type is decided by how much of the base shear is carried by walls: frame systems (frames take ≥ 65%), dual systems (frame- or wall-equivalent), wall systems (walls take ≥ 65%). A torsionally flexible system (r<sup>2</sup> &lt; l<sub>s</sub><sup>2</sup>) gets a low q whatever its elements are.</p>
    {{eq:5.1}}{{eq:5.2}}
    <h2>Overstrength ratio α<sub>u</sub>/α<sub>1</sub></h2>
    <p>Default values: 1.1 one-storey frames; 1.2 multi-storey one-bay frames, coupled walls, wall-equivalent dual systems; 1.3 multi-storey multi-bay frames and frame-equivalent dual systems; 1.0 for two uncoupled walls per direction; 1.1 other uncoupled wall systems. A pushover may justify up to 1.5.</p>
    <h2>Irregularity</h2><p>Buildings not regular in elevation take q<sub>0</sub> reduced by 20%. Non-regular in plan affects the model (3D) and, for wall systems, α<sub>u</sub>/α<sub>1</sub>.</p>
    <h2>Curvature ductility</h2>{{eq:5.4}}{{eq:5.5}}
    <p>If class B steel is used in critical regions of DCM members, μ<sub>φ</sub> is increased by 50%. DCH requires class C.</p>` });

  add('ec8', { id: 'beams', ico: '5', min: 6, title: 'Beams (DCM / DCH)', html: `
    <h2>Geometry</h2>{{eq:5.6}}<p>The beam axis eccentricity relative to the column should be ≤ b<sub>c</sub>/4.</p>
    <h2>Design moments and shears</h2>
    <p>Bending: from the analysis, with the slab steel within the effective flange width counted in the resistance used for capacity design. Shear: capacity design.</p>{{eq:5.8}}{{fig:5.1}}
    <h2>Critical regions</h2>
    <p>l<sub>cr</sub> = h<sub>w</sub> (DCM) or 1.5h<sub>w</sub> (DCH) from the column face. Inside:</p>
    {{eq:5.11}}{{eq:5.12}}
    <p>The compression reinforcement in the critical region must be at least half the tension reinforcement, and at least 2⌀14 run along the whole top and bottom (DCM).</p>
    {{eq:5.13}}
    <p>The first hoop is placed ≤ 50 mm from the column face; hoops ⌀ ≥ 6 mm.</p>
    <h2>Anchorage in joints</h2><p>Bars passing through interior joints are limited in diameter (d<sub>bL</sub>/h<sub>c</sub>) to prevent bond slip under cyclic loading (§5.6.2.2).</p>` });

  add('ec8', { id: 'columns', ico: '6', min: 6, title: 'Columns (DCM / DCH)', html: `
    <h2>Axial load</h2><p>ν<sub>d</sub> = N<sub>Ed</sub>/(A<sub>c</sub>f<sub>cd</sub>) ≤ 0.65 (DCM) or 0.55 (DCH). High compression destroys ductility.</p>
    <h2>Capacity design shear</h2>{{eq:5.9}}
    <h2>Longitudinal steel</h2><p>1% ≤ ρ<sub>l</sub> ≤ 4%; in symmetric sections symmetric reinforcement; at least one intermediate bar on each side.</p>
    <h2>Critical regions</h2>{{eq:5.14}}
    <p>If l<sub>cl</sub>/h<sub>c</sub> &lt; 3 the whole height is critical.</p>{{eq:5.15}}{{eq:5.16a}}{{eq:5.17a}}{{fig:5.7}}
    <p>At the base of the column ω<sub>wd</sub> ≥ 0.08 (DCM). Hoop spacing: {{eq:5.18}} Every corner bar and every other bar must be tied, with no bar farther than 200 mm (DCM) or 150 mm (DCH) from a tied one.</p>` });

  add('ec8', { id: 'walls', ico: '7', min: 8, title: 'Ductile walls', html: `
    <p>Walls are the backbone of most Israeli RC buildings. EN 1998 distinguishes <b>ductile walls</b> (one plastic hinge at the base) and <b>large lightly reinforced walls</b> (rocking and cracking along their length, used for long walls in DCM).</p>
    <h2>Geometry</h2>{{eq:5.7}}
    <h2>Design envelopes</h2>{{fig:5.3}}<p>The moment diagram is shifted by the tension-shift a<sub>1</sub> and linearised above the critical height, so that the wall stays elastic above h<sub>cr</sub>. Shears are increased by 50% (DCM) or by ε (DCH).</p>{{eq:5.25}}
    <h2>Critical region</h2>{{eq:5.19a}}{{eq:5.19b}}
    <h2>Boundary elements</h2><p>Confinement is required where ε<sub>c</sub> &gt; 0.0035, over a length l<sub>c</sub> from the edge, not less than 0.15l<sub>w</sub> or 1.5b<sub>w</sub>.</p>{{eq:5.20}}{{eq:5.21}}{{fig:5.8}}
    <h2>Axial load</h2><p>ν<sub>d</sub> ≤ 0.40 in DCM and 0.35 in DCH.</p>
    <h2>Sliding</h2><p>At construction joints and at the base the shear must not slide: dowels, inclined bars and the friction of the compression zone. {{eq:5.42}}</p>` });

  add('ec8', { id: 'joints-detailing', ico: '8', min: 5, title: 'Joints and detailing', html: `
    <h2>Beam–column joints</h2>
    <p>In DCM, horizontal confinement hoops of the column continue through the joint; exceptions for joints confined on all four sides by beams. In DCH, the joint shear is checked explicitly:</p>
    {{eq:5.22}}{{eq:5.33}}
    <h2>Anchorages and splices</h2><p>Lap splices are not allowed inside critical regions of beams and are discouraged in columns; where used, they need transverse reinforcement as in §5.6.3. 135° hooks with 10d<sub>bw</sub> extensions are required for hoops.</p>
    <h2>Secondary seismic members</h2><p>Members not part of the lateral system must still follow the imposed displacements while carrying gravity loads (§4.2.2).</p>` });

  add('ec8', { id: 'drift-pd', ico: '9', min: 4, title: 'Drift, P-Δ and separation', html: `
    {{eq:4.28}}<p>θ ≤ 0.1: second-order effects may be ignored; 0.1–0.2: multiply seismic effects by 1/(1 − θ); θ ≤ 0.3 always.</p>
    {{eq:4.31}}{{eq:4.32}}{{eq:4.33}}
    <div class="il">Israeli NA: ν = 0.4 for importance classes א, ב and 0.5 for ג.</div>
    <h2>Separation between buildings</h2><p>Adjacent buildings must be separated by the SRSS of their peak displacements (§4.4.2.7) to avoid pounding.</p>` });

  add('ec8', { id: 'il-specifics', ico: '🇮🇱', min: 5, title: 'Israeli specifics you must remember', html: `
    <ul>
      <li><b>Ductility classes:</b> DCM and DCH allowed. q<sub>0</sub> per the standard only.</li>
      <li><b>Transfer structures (4.5):</b> not allowed, except where Z ≤ 0.075 (up to 12 storeys) or Z &gt; 0.075 (up to 8 storeys), plus the top two penthouse floors. When allowed, shear and punching forces of the transfer elements get an extra factor 1.5.</li>
      <li><b>Tie beams between footings:</b> h<sub>w</sub> ≥ 0.40 m and b<sub>w</sub> ≥ 0.25 m up to 3 storeys; h<sub>w</sub> ≥ 0.50 m for 4 storeys or more; ρ<sub>s</sub> ≥ 0.4%. A slab tying the footings: t ≥ 0.20 m and ρ ≥ 0.2%.</li>
      <li><b>Active faults:</b> no building within 15 m (ground A/B or rock up to 30 m deep) or 100 m (other ground) of an active fault trace.</li>
      <li><b>Damage limitation:</b> 95-year event, ν = 0.4 / 0.5, γ<sub>d</sub> = 1.3 for brittle and 1.1 for ductile elements in the DLR checks.</li>
      <li><b>Soil:</b> no data → class E; class F → site study; class C importance buildings on F may use E×2.</li>
    </ul>` });

  /* ===================== EN 1990 ===================== */
  add('ec0', { id: 'basis', ico: '1', min: 5, title: 'Limit states and design situations', html: `
    <p>EN 1990 is the "operating system" of all Eurocodes: it defines what a limit state is, how actions are classified and combined, and how partial factors are applied.</p>
    <h2>Limit states</h2><p><b>ULS</b> (ultimate) concern safety: EQU (static equilibrium), STR (internal failure or excessive deformation), GEO (ground), FAT (fatigue). <b>SLS</b> concern function, comfort and appearance: deflection, cracking, vibration.</p>
    <h2>Design situations</h2><p>Persistent (normal use), transient (construction, repair), accidental (fire, impact, explosion) and seismic. Each has its own combination formula.</p>
    <h2>Design working life</h2>{{tab:2.1}}
    <div class="il">Israeli NA: category 1 = 10 years; 2 = 50 years (replaceable parts); 3 = 25–50 years; 4 = 50 years.</div>
    <h2>Partial factor method</h2>{{eq:6.1a}}{{eq:6.2}}<p>Actions are factored up (γ<sub>F</sub>), resistances factored down (γ<sub>M</sub>). E<sub>d</sub> ≤ R<sub>d</sub>.</p>` });
  add('ec0', { id: 'combinations', ico: '2', min: 7, title: 'Combinations of actions', html: `
    <h2>ULS — persistent and transient</h2>{{eq:6.10}}{{eq:6.10a}}{{eq:6.10b}}
    <p>One variable action leads; the others accompany with ψ<sub>0</sub>. Expression 6.10 or the less favourable of 6.10a/6.10b may be used.</p>
    {{tab:A1.2(B)}}
    <div class="il">Israel: for RC, the factors of SI 466-1 apply instead (1.4G + 1.6Q etc.). For other materials Set B is used with expression 6.10 only.</div>{{tab:IL2.1}}{{tab:IL2.2}}
    <h2>Accidental and seismic</h2>{{eq:6.11b}}{{eq:6.12b}}
    <h2>SLS</h2>{{eq:6.14b}}{{eq:6.15b}}{{eq:6.16b}}
    {{tab:A1.1}}` });
  add('ec0', { id: 'reliability', ico: '3', min: 4, title: 'Reliability (Annex C)', html: `
    <p>The partial factors are calibrated to a target reliability index β (3.8 for 50 years in consequence class CC2). Annex C explains the link between β, the probability of failure and the design values. {{eq:C.1}}</p>` });

  /* ===================== EN 1991-1-1 ===================== */
  add('ec1', { id: 'self-weight', ico: '1', min: 4, title: 'Densities and self-weight', html: `
    <p>Self-weight is a permanent action, usually a single characteristic value computed from nominal dimensions and densities.</p>{{tab:A.1}}
    <p>Reinforced concrete: 25 kN/m³ (normal reinforcement), +1 kN/m³ for wet concrete. Non-structural parts (screeds, finishes, ceilings, services) are permanent; movable partitions are imposed.</p>` });
  add('ec1', { id: 'imposed', ico: '2', min: 6, title: 'Imposed loads on buildings (with the Israeli NA)', html: `
    {{tab:6.1}}
    <p>Each category has a uniform load q<sub>k</sub> (global effects) and a concentrated load Q<sub>k</sub> (local effects, not combined with q<sub>k</sub>).</p>
    <div class="il">Israel replaces Table 6.2 with Table NA.2, splitting the categories into subcategories (dwellings, stairs, balconies, shelter floors…).</div>{{tab:NA.2}}{{tab:NA.3}}
    <h2>Movable partitions</h2><p>Self-weight ≤ 1.0 kN/m → 0.5 kN/m²; ≤ 2.0 kN/m → 0.8 kN/m²; ≤ 3.0 kN/m → 1.2 kN/m².</p>
    <h2>Reductions</h2>{{eq:NA.1}}{{eq:NA.2}}<p>α<sub>A</sub> for floors/beams by loaded area; α<sub>n</sub> for columns/walls by number of storeys. They may not be combined.</p>
    <h2>Garages, roofs, barriers</h2>{{tab:NA.4}}{{tab:NA.5}}<p>Parapet and barrier loads in Israel: SI 1142.</p>` });
})(window.EC);
