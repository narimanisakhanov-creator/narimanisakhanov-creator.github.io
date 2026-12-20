// The near hand is drawn in handle space. Its knuckles track both ends of
// the projected grip, including the small side-to-side movements of the spout.
function pitcherHand(box) {
  const layer = document.createElementNS('http://www.w3.org/2000/svg','svg');
  layer.setAttribute('class','shot-art');
  layer.setAttribute('aria-hidden','true');
  layer.innerHTML = `<defs>
    <linearGradient id="skin" x1=".2" y1="0" x2=".5" y2="1">
      <stop stop-color="#ffdfb4"/><stop offset=".35" stop-color="#e8ab77"/><stop offset=".84" stop-color="#af6440"/><stop offset="1" stop-color="#653627"/>
    </linearGradient>
    <linearGradient id="thumb" x2=".14" y2="1"><stop stop-color="#ffdfb1"/><stop offset=".6" stop-color="#dea279"/><stop offset="1" stop-color="#a95e40"/></linearGradient>
    <linearGradient id="linen" x2=".25" y2="1"><stop stop-color="#f6ecda"/><stop offset=".45" stop-color="#d9c9b5"/><stop offset="1" stop-color="#726353"/></linearGradient>
    <linearGradient id="edge-fade"><stop offset=".34" stop-color="white"/><stop offset=".95" stop-color="black"/></linearGradient>
    <mask id="sleeve-mask"><path fill="url(#edge-fade)" d="M77 -212H425V80H77Z"/></mask>
    <g id="knuckle"><path d="M-12 0C-21 -12 -15 -19 -4 -21L26 -25Q50 -25 45 4L19 12Q8 14 -12 0Z" fill="url(#skin)"/><path d="M-13 -12Q-10 -19 11 -19" stroke="#ffe2be" stroke-width="2.6" fill="none" opacity=".55"/></g>
  </defs>
  <g>
    <path d="M27 -55C51 -59 80 -46 106 -61L137 -78L176 -7L112 16C89 26 83 48 52 49L16 38L-8 -22Z" fill="url(#skin)"/>
    <g id="pour-cuff" mask="url(#sleeve-mask)">
      <path d="M112 -77L150 -103L162 -100L188 -115L208 -115L397 -199L423 -61L249 -15L219 1L186 2L152 19Z" fill="url(#linen)"/>
      <path d="M127 -51L150 -97L137 -53L170 -83L142 -38ZM172 -21L260 -50L186 -13L201 -4L160 6Z" fill="#594331" opacity=".38"/>
      <path d="M92 -61Q112 -74 126 -77Q157 -40 156 12L120 31Q115 -22 92 -61Z" fill="url(#linen)"/>
      <path d="M98 -60Q120 -19 125 23M123 -71Q150 -31 150 8" stroke="#76604a" stroke-dasharray="3 2" opacity=".62" fill="none"/>
      <circle cx="137" cy="4" r="6" fill="#645241"/><circle cx="136" cy="2" r="5" fill="#efe4cf"/>
    </g>
    <path d="M-12 -42L28 -49L43 34L8 43L-14 3Z" fill="#693626"/>
    <g id="pour-lower">
      <use href="#knuckle" transform="translate(13 38) scale(.8)"/>
      <use href="#knuckle" transform="translate(4 21) scale(.95)"/>
    </g>
    <g id="pour-upper">
      <use href="#knuckle" transform="translate(0 1)"/>
      <use href="#knuckle" transform="translate(2 -21)"/>
    </g>
    <path d="M56 -3Q65 11 77 9" fill="none" stroke="#773e2a" stroke-width="2" opacity=".4"/>
    <g id="pour-thumb">
      <path d="M81 -26C71 -18 50 -11 35 -19L9 -28Q-20 -32 -28 -44C-37 -56 -28 -65 -13 -64L35 -60Q67 -59 81 -26Z" fill="url(#thumb)"/>
      <path d="M-25 -56Q-15 -62 -5 -56L-7 -43Q-23 -43 -25 -49Z" fill="#ffe1be" opacity=".8"/>
      <path d="M14 -49L13 -40M19 -48L18 -40" fill="none" stroke="#773e2a" stroke-width="2" opacity=".4"/>
    </g>
  </g>`;
  box.append(layer);
  const grip=layer.lastElementChild;
  const cuff=grip.querySelector('#pour-cuff'), thumb=grip.querySelector('#pour-thumb');
  const lower=grip.querySelector('#pour-lower'), upper=grip.querySelector('#pour-upper');
  function flex(pressure,roll) {
    cuff.setAttribute('transform',`rotate(${roll} 109 -16)`);
    lower.setAttribute('transform',`rotate(${4*pressure} 42 21)`);
    upper.setAttribute('transform',`rotate(${-2.6*pressure} 38 -7)`);
    thumb.setAttribute('transform',`rotate(${-4.8*pressure+.2*roll} 69 -32)`);
  }
  return {layer,grip,flex};
}
