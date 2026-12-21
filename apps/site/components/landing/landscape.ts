// Flat inks for the downloadable illustration, independent of the site's theme.
export const inks = {
  Dawn: ["#ffd3ab", "#fff4d6", "#f79a76", "#bc7077", "#625578", "#353c62", "#172940", "#eea88c"],
  Day: ["#a9d8ed", "#fffbe9", "#dceef2", "#91b5c8", "#487e98", "#23586c", "#122f3a", "#78b8cf"],
  Dusk: ["#8989be", "#ffe4ab", "#efa88f", "#bf7a89", "#684d7c", "#38375e", "#161c37", "#766d9d"],
};

export type Light = keyof typeof inks;
export const lights = Object.keys(inks) as Light[];

export function landscape(light: Light, height: number, birds: boolean) {
  const [sky, paper, haze, far, rock, shade, ink, water] = inks[light];
  const sunY = 288 - height * 2;
  const pine = (x: number, y: number, size: number) =>
    `<use href="#pine" transform="translate(${x} ${y}) scale(${size})"/>`;

  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1200 540" width="2400" height="1080">
    <defs><path id="pine" fill="${ink}" d="M0 -92 5 -67 3 -68 9 -49 5 -51 14 -27 9 -29 17 -8 2 -11 2 0H-2V-11L-16 -7 -10 -27 -14 -25 -5 -52 -10 -49 -3 -69 -5 -67Z"/></defs>
    <path fill="${sky}" d="M0 0H1200V540H0Z"/>
    <circle cx="729" cy="${sunY}" r="82" fill="${paper}"/>
    <path fill="${paper}" opacity=".57" d="M0 87H112L149 94H304L376 99H0ZM880 138H940L977 130H1200V144H825ZM513 158H627L662 161H470Z"/>
    <path fill="${haze}" d="M0 210 187 162 391 222 467 199 515 206 578 186 595 190 651 169 698 199 715 195 781 217 960 145 1200 110V360H0Z"/>
    <path fill="${far}" d="M0 163 252 137 446 255 557 212 580 220 602 213 676 238 710 226 732 232 818 193 859 200 1046 103 1200 197V356H0Z"/>
    <path fill="${rock}" d="M0 178 59 159 131 103 152 114 204 75 225 82 245 68 268 93 284 99 365 172 383 169 431 207 452 205 538 255 602 269 683 311 743 306 805 259 832 252 909 182 928 179 993 123 1072 169 1100 158 1200 199V356H0Z"/>
    <path fill="${paper}" d="M121 111 131 103 152 114 204 75 225 82 245 68 268 93 284 99 365 172 307 143 272 116 282 139 249 112 237 123 245 80 216 110 226 92 197 108 208 87 161 130 134 114 102 137ZM861 228 909 182 928 179 993 123 1072 169 1014 151 1030 174 988 143 966 180 968 157 914 201 916 191Z"/>
    <path fill="${shade}" d="M0 127 52 159 80 149 130 193 169 199 193 218 250 226 335 273 354 268 412 294 449 290 504 312 568 322 641 350H0ZM691 351 812 310 870 266 904 264 1008 204 1046 209 1200 101V352Z"/>
    <path fill="${water}" d="M0 350H1200V540H0Z"/>
    <path fill="${rock}" d="M0 350H683L608 369 487 372 528 378 409 397 311 417 357 421 0 480ZM738 350H1200V469L935 419 1027 410 841 381 882 377Z"/>
    <path fill="${shade}" d="M0 350H540L451 357 427 365 300 369 358 374 190 416 0 430ZM805 350H1200V420L1070 391 1128 388 930 369 977 366Z"/>
    <path fill="${paper}" d="M565 351H929L778 354H661ZM638 363H836L724 367ZM688 376H767L734 379ZM618 397H738L686 400ZM712 410H827L760 413ZM574 447H810L717 451ZM701 484H868L776 487ZM570 503H773L712 506Z"/>
    <path fill="${ink}" d="M0 294 144 344 280 354 426 397 268 405 326 423 134 438 0 450ZM910 357 991 326 1056 320 1200 269V378L1102 367Z"/>
    ${pine(6, 352, 1.94)}${pine(49, 358, 1.29)}${pine(85, 366, 1.72)}${pine(123, 364, 1.05)}${pine(146, 375, 0.83)}${pine(186, 378, 1.27)}${pine(212, 368, 0.62)}${pine(268, 382, 0.8)}${pine(305, 389, 0.48)}
    ${pine(992, 345, 0.44)}${pine(1025, 349, 0.78)}${pine(1045, 339, 0.45)}${pine(1080, 343, 0.9)}${pine(1115, 321, 0.65)}${pine(1159, 322, 1.45)}${pine(1190, 321, 1.15)}
    <path fill="${ink}" d="M0 540V501L126 480 242 502 268 500 430 540ZM740 540 962 485 1010 483 1105 446 1200 433V540Z"/>
    <path fill="${paper}" d="M554 357V426H511ZM559 378 582 426H559Z"/>
    <path fill="${ink}" d="M508 430H590L572 439H519Z"/>
    ${birds ? `<path stroke="${ink}" stroke-width="3" stroke-linecap="round" fill="none" d="M419 92Q432 90 440 101 445 88 460 87M486 73Q495 72 502 80 505 70 516 68M490 122Q497 122 502 128 505 120 514 119"/>` : ""}
  </svg>`;
  return `data:image/svg+xml,${encodeURIComponent(svg)}`;
}
