/**
 * De bever als eigen SVG, zodat hij er op elk apparaat hetzelfde uitziet
 * (emoji verschillen per systeem). Houdingen via een class op de <svg>:
 * idle, point (arm wijst naar rechts; spiegel met `flip`), happy, think, wave, sleep.
 * De naam kiest het kind (oudergedeelte); die staat nooit in de code.
 */
export type Pose = 'idle' | 'point' | 'happy' | 'think' | 'wave' | 'sleep';

const SVG_NS = 'http://www.w3.org/2000/svg';

const BEAVER = `
  <ellipse class="shadow" cx="50" cy="107" rx="30" ry="4"/>
  <g class="tail"><ellipse cx="80" cy="92" rx="17" ry="9" transform="rotate(-25 80 92)"/>
    <path class="tail-lines" d="M70 92 l18 -8 M72 97 l18 -8 M75 87 l8 12 M82 84 l8 12"/></g>
  <g class="body-group">
    <ellipse class="foot" cx="38" cy="102" rx="9" ry="4.5"/>
    <ellipse class="foot" cx="62" cy="102" rx="9" ry="4.5"/>
    <ellipse class="body" cx="50" cy="74" rx="28" ry="30"/>
    <ellipse class="belly" cx="50" cy="80" rx="17" ry="20"/>
    <g class="arm arm-l"><ellipse cx="25" cy="74" rx="7" ry="15"/></g>
    <g class="arm arm-r"><ellipse cx="75" cy="74" rx="7" ry="15"/></g>
    <g class="head">
      <circle class="ear" cx="31" cy="17" r="7"/>
      <circle class="ear" cx="69" cy="17" r="7"/>
      <circle class="ear-in" cx="31" cy="17" r="3.5"/>
      <circle class="ear-in" cx="69" cy="17" r="3.5"/>
      <ellipse class="face" cx="50" cy="36" rx="26" ry="23"/>
      <ellipse class="muzzle" cx="50" cy="45" rx="13" ry="9"/>
      <g class="eyes">
        <circle class="eye" cx="40" cy="31" r="5"/>
        <circle class="eye" cx="60" cy="31" r="5"/>
        <circle class="pupil" cx="41" cy="32" r="2.6"/>
        <circle class="pupil" cx="61" cy="32" r="2.6"/>
        <circle class="glint" cx="42" cy="30.5" r="1"/>
        <circle class="glint" cx="62" cy="30.5" r="1"/>
      </g>
      <g class="lids"><path d="M35 32 q5 4 10 0 M55 32 q5 4 10 0"/></g>
      <ellipse class="nose" cx="50" cy="40" rx="5" ry="3.4"/>
      <path class="mouth" d="M44 46 q6 4 12 0"/>
      <rect class="tooth" x="45.6" y="47" width="4" height="6" rx="1"/>
      <rect class="tooth" x="50.4" y="47" width="4" height="6" rx="1"/>
      <circle class="cheek" cx="32" cy="42" r="3.5"/>
      <circle class="cheek" cx="68" cy="42" r="3.5"/>
    </g>
    <g class="zzz"><text x="74" y="16">z</text><text x="82" y="8">z</text></g>
  </g>`;

export function mascot(pose: Pose = 'idle', extraClass = '', flip = false): SVGSVGElement {
  const svg = document.createElementNS(SVG_NS, 'svg');
  svg.setAttribute('viewBox', '0 0 100 112');
  svg.setAttribute('aria-hidden', 'true');
  svg.setAttribute('focusable', 'false');
  svg.innerHTML = BEAVER;
  setPose(svg, pose, flip);
  if (extraClass) svg.classList.add(...extraClass.split(' ').filter(Boolean));
  return svg;
}

export function setPose(svg: SVGSVGElement, pose: Pose, flip = false): void {
  const keep = [...svg.classList].filter((c) => !c.startsWith('pose-') && c !== 'flip' && c !== 'beaver');
  svg.setAttribute('class', ['beaver', `pose-${pose}`, flip && 'flip', ...keep].filter(Boolean).join(' '));
}
