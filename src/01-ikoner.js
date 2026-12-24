/* ---------- ikoner ----------
   Værktøjer tegnes i 32×32 med to toner: linjer i tekstfarven, og det værktøjet laver i accentfarven.
   .f = svag udfyldning, .a = accentlinje, .af = accentudfyldning */
const IT={
 sketch:'<path class="f" d="M3 21.5 16 15l13 6.5L16 28z"/><path d="M12.4 16.8 3 21.5 16 28l13-6.5-5-2.5"/><path class="a" d="m13.5 20.5 1-4.6L25.4 5l3.4 3.4L18 19.4zM23 7.4l3.4 3.4"/>',
 extrude:'<path class="f" d="M6 17.5 16 22.5V29L6 24zM26 17.5 16 22.5V29l10-5z"/><path d="M11 15 6 17.5l10 5 10-5-5-2.5M6 17.5V24l10 5 10-5v-6.5M16 22.5V29"/><path class="a" d="M16 18V4m-4.5 4.5L16 4l4.5 4.5"/>',
 revolve:'<path class="f" d="M6 14v8c0 3 4.5 5.4 10 5.4S26 25 26 22v-8z"/><path d="M6 14v8c0 3 4.5 5.4 10 5.4S26 25 26 22v-8"/><ellipse cx="16" cy="14" rx="10" ry="4.4"/><path d="M16 3v22" stroke-dasharray="2.6 2.6"/><path class="a" d="M8.6 7.6C10.3 5.8 13 4.8 16 4.800c3.7 0 6.9 1.5 8.3 3.700m.4-4.1-.2 4.4-4.3-.8"/>',
 loft:'<path class="f" d="M4 24.5 13 20.500l9 4-9 4zM22 24.500C22 17 27.5 16 27.5 8.500L15.5 8.500C15.5 15 4 17 4 24.500z"/><path d="m4 24.5 9 4 9-4-9-4z"/><ellipse class="a" cx="21.5" cy="7.5" rx="6" ry="2.9"/><path d="M4 24.500C4 16 15.5 16 15.5 8M22 24.500c0-8 5.5-9 5.5-16.5"/>',
 box:'<path class="f" d="M5 10.5 16 16v12.500L5 23z"/><path d="M16 4.5 27 10v12.500L16 28 5 22.500V10zM5 10l11 5.500L27 10M16 15.500V28"/>',
 cyl:'<path class="f" d="M7 8v16c0 2.5 4 4.5 9 4.500s9-2 9-4.500V8c0 2.5-4 4.5-9 4.500S7 10.5 7 8z"/><ellipse cx="16" cy="8" rx="9" ry="4.3"/><path d="M7 8v16c0 2.4 4 4.3 9 4.300s9-1.9 9-4.300V8"/>',
 sphere:'<circle class="f" cx="16" cy="16" r="11.5"/><circle cx="16" cy="16" r="11.5"/><path d="M4.5 16c0 2.3 5.1 4.2 11.5 4.200S27.5 18.3 27.5 16"/><path d="M4.5 16c0-2.3 5.1-4.2 11.5-4.200s11.5 1.9 11.5 4.2" stroke-dasharray="2.2 2.6"/>',
 hole:'<path class="f" d="M3 13.5 16 20v8L3 21.500zM29 13.5 16 20v8l13-6.500z"/><path d="M16 7l13 6.500L16 20 3 13.500zM3 13.500v8L16 28l13-6.500v-8M16 20v8"/><ellipse class="af" cx="16" cy="13.5" rx="5.4" ry="2.7"/>',
 pull:'<path class="f" d="M4 20.5 16 26v3.500L4 24zM28 20.5 16 26v3.500L28 24z"/><path d="M4 20.500V24l12 5.500L28 24v-3.5"/><path class="af" d="m16 15 12 5.500L16 26 4 20.500z" opacity=".5"/><path d="m16 15 12 5.500L16 26 4 20.500z"/><path class="a" d="M16 20.500V4m-4.5 4.500L16 4l4.5 4.5"/>',
 fillet:'<path class="f" d="M5 27V17A12 12 0 0 1 17 5h10v22z"/><path d="M17 5h10v22H5V17"/><path class="a w" d="M5 17A12 12 0 0 1 17 5"/><path d="M5 11V5h6" stroke-dasharray="1.8 2.6" opacity=".6"/>',
 chamfer:'<path class="f" d="M5 27V16L16 5h11v22z"/><path d="M16 5h11v22H5V16"/><path class="a w" d="M5 16 16 5"/><path d="M5 10V5h5" stroke-dasharray="1.8 2.6" opacity=".6"/>',
 text:'<path class="f" d="M3 23.5 16 17.500l13 6L16 29.500z"/><path d="M9 20.7 3 23.500l13 6 13-6-6-2.8"/><path class="a w" d="M8.5 7.500V4h15v3.500M16 4v17.500M12.5 21.500h7"/>',
 pattern:'<rect class="f" x="4" y="18" width="10" height="10" rx="1.5"/><rect x="4" y="18" width="10" height="10" rx="1.5"/><rect class="a" x="18" y="18" width="10" height="10" rx="1.5"/><rect class="a" x="4" y="4" width="10" height="10" rx="1.5"/><rect class="a" x="18" y="4" width="10" height="10" rx="1.5"/>',
 cpattern:'<circle cx="16" cy="16" r="10.5" stroke-dasharray="2 3" opacity=".6"/><circle class="f" cx="16" cy="5.5" r="3.5"/><circle class="k" cx="16" cy="5.5" r="3.5"/><circle class="a k" cx="25.1" cy="21.2" r="3.5"/><circle class="a k" cx="6.9" cy="21.2" r="3.5"/><path class="a" d="M22.5 6.500c2 1.4 3.4 3.4 4 5.800m1.7-2.7-1.5 3.1-3-1.7"/>',
 mirror:'<path class="f" d="M12 7v18H3z"/><path d="M12 7v18H3z"/><path class="a" d="M20 7v18h9z"/><path d="M16 3v26" stroke-dasharray="3 2.6" opacity=".75"/>',
 measure:'<path d="M4 6v20M28 6v20"/><path class="a" d="M5.5 16h21M10 11.5 5.5 16l4.5 4.500M22 11.500l4.5 4.5-4.5 4.5"/>',
 section:'<path class="f" d="M5 10.5 16 16v12.500L5 23z"/><path d="M16 4.5 27 10v12.500L16 28 5 22.500V10zM5 10l11 5.500L27 10M16 15.500V28"/><path class="af" d="m10.5 7.2 11 5.500v12.500l-11-5.500z" opacity=".55"/><path class="a" d="m10.5 7.2 11 5.500v12.500l-11-5.500z"/>',
 print:'<path d="M5 28V5h22v23M3 28h26"/><path d="M13 5h6v4l-3 3.500L13 9z"/><path class="a w" d="M10.5 24.500h11M11.5 20.500h9M13 16.500h6"/>'
};
/* små ikoner i 24×24 til menuer, paneler og skitsen */
const IU={
 folder:'<path d="M3 6.500A1.5 1.5 0 0 1 4.5 5H9l2.2 2.500h8.300A1.5 1.5 0 0 1 21 9v8.500a1.5 1.5 0 0 1-1.5 1.500h-15A1.5 1.5 0 0 1 3 17.500z"/>',
 new:'<path d="M13.5 3H6v18h12V7.500zM13.5 3v4.500H18M12 11v6M9 14h6"/>',
 import:'<path d="M12 3v11m-4-4 4 4 4-4M4 16v4h16v-4"/>',export:'<path d="M12 14V3M8 7l4-4 4 4M4 16v4h16v-4"/>',
 share:'<circle cx="18" cy="5" r="2.5"/><circle cx="6" cy="12" r="2.5"/><circle cx="18" cy="19" r="2.5"/><path d="m8.2 10.8 7.6-4.500M8.2 13.200l7.6 4.5"/>',
 undo:'<path d="M8 13 4 9l4-4M4 9h10a6 6 0 0 1 0 12h-3"/>',redo:'<path d="m16 13 4-4-4-4M20 9H10a6 6 0 0 0 0 12h3"/>',
 search:'<circle cx="10.5" cy="10.5" r="6.5"/><path d="m15.5 15.5 5 5"/>',help:'<circle cx="12" cy="12" r="9"/><path d="M9.3 9.300A2.8 2.8 0 1 1 12 13v1.200M12 17.200v.1"/>',
 save:'<path d="M4.5 4.5h12L19.5 7.5v12h-15zM8 4.5v5h7.500v-5M8 19.500v-6h8v6"/>',file:'<path d="M13.5 3H6v18h12V7.500zM13.5 3v4.500H18"/>',
 menu:'<path d="M4 7h16M4 12h16M4 17h16"/>',close:'<path d="m6 6 12 12M18 6 6 18"/>',check:'<path d="m4.5 12.5 5 5L20 7"/>',
 eye:'<path d="M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12z"/><circle cx="12" cy="12" r="3"/>',
 eyeoff:'<path d="M4 4l16 16M9.5 5.800A9 9 0 0 1 12 5.500C18 5.5 21.5 12 21.5 12a17 17 0 0 1-3.2 3.900M6.2 7.700A17 17 0 0 0 2.5 12S6 18.5 12 18.500a9 9 0 0 0 3.8-.9"/>',
 more:'<circle cx="5.5" cy="12" r="1" fill="currentColor"/><circle cx="12" cy="12" r="1" fill="currentColor"/><circle cx="18.5" cy="12" r="1" fill="currentColor"/>',
 home:'<path d="m3.5 11.5 8.5-7 8.5 7M6 9.500V20h12V9.5"/>',fit:'<path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5"/>',
 cursor:'<path d="m5 3 14 8-6 1.500L10 19z"/>',line:'<path d="m4 19 6-13 5 9 5-11"/><circle cx="4" cy="19" r="1.5"/><circle cx="20" cy="4" r="1.5"/>',
 rect:'<rect x="4" y="6" width="16" height="12"/>',crect:'<rect x="4" y="6" width="16" height="12"/><path d="M12 10v4M10 12h4"/>',circle:'<circle cx="12" cy="12" r="8"/><circle cx="12" cy="12" r=".8" fill="currentColor"/>',
 hex:'<path d="m12 3 8 4.500v9L12 21l-8-4.500v-9z"/>',slot:'<rect x="3" y="8" width="18" height="8" rx="4"/>',corner:'<path d="M5 20v-8a7 7 0 0 1 7-7h7"/><path d="M5 8V5h3" opacity=".5"/>',
 trash:'<path d="M4.5 7h15M9 7V4.500h6V7M6.5 7l1 13h9l1-13M10.5 11v5M13.5 11v5"/>',pencil:'<path d="m4 20 1-4.500L16.5 4l3.5 3.500L8.5 19zM14.5 6l3.5 3.5"/>',
 gear:'<circle cx="12" cy="12" r="3.2"/><path d="M12 2.800v3M12 18.200v3M2.8 12h3M18.2 12h3M5.5 5.500l2.1 2.100M16.4 16.400l2.1 2.100M5.5 18.500l2.1-2.100M16.4 7.600l2.1-2.1"/>',
 steps:'<path d="M9 6h11M9 12h11M9 18h11"/><circle cx="4.5" cy="6" r="1.3"/><circle cx="4.5" cy="12" r="1.3"/><circle cx="4.5" cy="18" r="1.3"/>',
 chev:'<path d="m9 5 7 7-7 7"/>',copy:'<rect x="8" y="8" width="12" height="12" rx="1.5"/><path d="M16 8V4H4v12h4"/>',plus:'<path d="M12 5v14M5 12h14"/>',
 warn:'<path d="M12 4 2.5 20h19zM12 10v4.500M12 17.200v.1"/>',info:'<circle cx="12" cy="12" r="9"/><path d="M12 11v5.500M12 7.700v.1"/>',power:'<path d="M12 3v8M6.5 6.500a8 8 0 1 0 11 0"/>',
 up:'<path d="M12 20V5m-6 6 6-6 6 6"/>',down:'<path d="M12 4v15m-6-6 6 6 6-6"/>',flag:'<path d="M6 21V4h11l-2 4 2 4H6"/>',grid:'<path d="M4 4h16v16H4zM4 9.300h16M4 14.700h16M9.3 4v16M14.7 4v16"/>',
 cube:'<path d="m12 3 8 4.500v9L12 21l-8-4.500v-9zM4 7.500l8 4.5 8-4.500M12 12v9"/>',planes:'<path d="m3 14 9-4.5 9 4.5-9 4.500zM12 3v11"/>',flip:'<path d="M12 3v18M8 7 3 17h5zM16 7l5 10h-5z"/>',center:'<circle cx="12" cy="12" r="6"/><path d="M12 2.500v5M12 16.500v5M2.5 12h5M16.5 12h5"/>',
 phone:'<rect x="7" y="2.5" width="10" height="19" rx="2"/><path d="M11 18.500h2"/>',pc:'<rect x="3" y="4.5" width="18" height="12" rx="1.5"/><path d="M8 20h8M12 16.500V20"/>',tablet:'<rect x="4.5" y="3" width="15" height="18" rx="2"/><path d="M11 18h2"/>',house:'<path d="m3.5 11.5 8.5-7 8.5 7M6 9.500V20h12V9.500M10 20v-5h4v5"/>'
};
const ti=(n,s='')=>`<svg class="ti" viewBox="0 0 32 32" aria-hidden="true" ${s}>${IT[n]||''}</svg>`;
const ui=(n,s='')=>`<svg class="ui" viewBox="0 0 24 24" aria-hidden="true" ${s}>${IU[n]||''}</svg>`;
