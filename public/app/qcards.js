/* Humdum: Do you know me? One answers five small question cards by picking options; the other guesses their
   picks later. A set being answered stays on this phone until it's sent. After that the room keeps the
   answers and hands them over one guess at a time. */
(function(){
"use strict";
var HD=window.Humdum,A=HD&&HD.api;if(!A)return;
var R0=HumRoom.data,DKEY="humdum-round-draft",DEEP_AT=5;
var COL={sky:"#BFDCF6",peri:"#C6CDF4",lilac:"#D8C9F3",rose:"#F5C2D7",aqua:"#BDE7F2",butter:"#F6E2B6"};
var CAT={food:["Food","butter"],comfort:["Comfort","sky"],habits:["Habits","aqua"],peeves:["Pet peeves","rose"],memories:["Memories","lilac"],whatif:["What if","peri"],us:["Us","rose"]};
var LV={light:["Light","Easy ones. Breakfasts, rain, chores."],cozy:["Cozy","Comfort, memories, weekends."],deep:["Deep","Love, worries, the future."]};

/* ---------- illustrations: flat pastel, navy line (same hand as Open When) ---------- */
var I={
poha:'<path d="M14 31c4-11 32-11 36 0" fill="#F6C443"/><g fill="#7CC38A" stroke="none"><circle cx="24" cy="25" r="2.3"/><circle cx="33" cy="22" r="2.3"/><circle cx="42" cy="26" r="2.3"/></g><path d="M41 18l6-3 1 6z" fill="#F6E2B6"/><path d="M10 31h44a22 18 0 0 1-44 0z" fill="#fff"/>',
dosa:'<ellipse cx="32" cy="45" rx="27" ry="9" fill="#fff"/><path d="M6 42 50 24l7 9-46 16z" fill="#E7B566"/><path d="M18 40l4-2M28 36l4-2M38 32l4-2"/><circle cx="51" cy="47" r="4.5" fill="#9FD3A8"/>',
paratha:'<ellipse cx="32" cy="42" rx="27" ry="10" fill="#fff"/><ellipse cx="32" cy="36" rx="21" ry="12" fill="#E9C27A"/><g fill="#C98A3E" stroke="none"><circle cx="20" cy="38" r="2"/><circle cx="40" cy="41" r="1.8"/><circle cx="44" cy="33" r="1.6"/></g><rect x="27" y="26" width="10" height="8" rx="2" fill="#FFF3B0"/>',
sleep:'<path d="M44 8a10 10 0 1 0 12 13 9 9 0 0 1-12-13z" fill="#F6E2B6"/><path d="M12 12h9l-9 9h9M26 22h6l-6 6h6"/><rect x="8" y="34" width="48" height="20" rx="10" fill="#fff"/><path d="M20 44h24" stroke-opacity=".35"/>',
chai:'<path d="M20 20h24l-4 36H24z" fill="#fff"/><path d="M21.3 31h21.4l-2.6 23.5H23.9z" fill="#D9A066" stroke="none"/><path d="M20 20h24l-4 36H24z"/><path d="M28 14c-3-3 3-5 0-9M36 14c-3-3 3-5 0-9"/>',
coffee:'<path d="M14 22h30v22a10 10 0 0 1-10 10H24a10 10 0 0 1-10-10z" fill="#fff"/><path d="M16 27h26" /><path d="M44 28h4a6 6 0 0 1 0 12h-4"/><path d="M17 24h24v3H17z" fill="#8A5A3B" stroke="none"/><path d="M24 15c-3-3 3-5 0-9M33 15c-3-3 3-5 0-9"/>',
umbrella:'<path d="M8 32a24 22 0 0 1 48 0c-4-3-8-3-12 0-4-3-8-3-12 0-4-3-8-3-12 0-4-3-8-3-12 0z" fill="#C6CDF4"/><path d="M32 32v18a5 5 0 0 1-10 0"/><path d="M12 44v5M48 42v5M54 54v4M8 56v3" stroke="#5B8FD1"/>',
movie:'<rect x="7" y="10" width="50" height="34" rx="4" fill="#C6CDF4"/><path d="M28 21l11 6-11 6z" fill="#fff"/><path d="M6 52c8-6 44-6 52 0v6H6z" fill="#D8C9F3"/>',
traffic:'<path d="M10 42l4-12a4 4 0 0 1 4-3h28a4 4 0 0 1 4 3l4 12v8H10z" fill="#F5C2D7"/><path d="M19 31h26l2 8H17z" fill="#fff"/><circle cx="20" cy="50" r="5" fill="#fff"/><circle cx="44" cy="50" r="5" fill="#fff"/><path d="M10 16l6 4M32 9v7M54 16l-6 4"/>',
dishes:'<ellipse cx="28" cy="47" rx="21" ry="7" fill="#fff"/><ellipse cx="28" cy="40" rx="21" ry="7" fill="#fff"/><ellipse cx="28" cy="40" rx="11" ry="3.5" stroke-opacity=".35"/><circle cx="47" cy="22" r="7" fill="#BDE7F2"/><circle cx="35" cy="15" r="4" fill="#BDE7F2"/><circle cx="54" cy="10" r="3" fill="#BDE7F2"/>',
laundry:'<rect x="12" y="7" width="40" height="50" rx="5" fill="#fff"/><path d="M12 18h40"/><circle cx="32" cy="37" r="12" fill="#BDE7F2"/><path d="M24 39c4-3 8 3 16-1" stroke-opacity=".5"/><g fill="#232C58" stroke="none"><circle cx="19" cy="12.5" r="1.7"/><circle cx="25" cy="12.5" r="1.7"/></g>',
groceries:'<path d="M27 25c-5-8-1-15 3-17 3 6 1 13-3 17z" fill="#9FD3A8"/><path d="M36 25c2-8 8-11 12-11-1 6-6 10-12 11z" fill="#9FD3A8"/><path d="M14 24h36l-4 32H18z" fill="#F6E2B6"/><path d="M24 31v6M40 31v6" stroke-opacity=".45"/>',
cooking:'<ellipse cx="28" cy="40" rx="21" ry="9" fill="#C6CDF4"/><path d="M48 39h13"/><ellipse cx="28" cy="38" rx="14" ry="5" fill="#F6C443" stroke="none"/><path d="M19 26c-3-3 3-6 0-10M28 24c-3-3 3-6 0-10M37 26c-3-3 3-6 0-10"/>',
mountains:'<circle cx="50" cy="14" r="6" fill="#F6E2B6"/><path d="M3 54 24 18l12 18 8-10 17 28z" fill="#C6CDF4"/><path d="M24 18l-7 12 5-2 3 3 4-3z" fill="#fff"/>',
beach:'<circle cx="20" cy="20" r="9" fill="#F6E2B6"/><path d="M4 38c6-5 10-5 16 0s10 5 16 0 10-5 16 0 8 3 8 3v12H4z" fill="#BDE7F2"/><path d="M4 50c14-5 42-5 56 0v7H4z" fill="#F6E2B6"/>',
haldi:'<circle cx="18" cy="16" r="7" fill="#F7A93B"/><circle cx="31" cy="11" r="5" fill="#F6C443"/><circle cx="18" cy="16" r="2.5" fill="#C9651F" stroke="none"/><path d="M12 33h40a20 15 0 0 1-40 0z" fill="#fff"/><ellipse cx="32" cy="33" rx="20" ry="5" fill="#F6C443"/>',
dhol:'<rect x="14" y="22" width="36" height="28" rx="4" fill="#F5C2D7"/><path d="M19 25l6 22 6-22 6 22 6-22" stroke-opacity=".6"/><ellipse cx="14" cy="36" rx="4.5" ry="14" fill="#fff"/><ellipse cx="50" cy="36" rx="4.5" ry="14" fill="#fff"/><path d="M50 5v11"/><circle cx="47" cy="16" r="3" fill="#232C58"/>',
thali:'<circle cx="32" cy="34" r="25" fill="#fff"/><circle cx="32" cy="34" r="19" stroke-opacity=".25"/><circle cx="23" cy="25" r="6" fill="#F6C443"/><circle cx="39" cy="22" r="6" fill="#F5A3A3"/><circle cx="43" cy="38" r="6" fill="#9FD3A8"/><path d="M14 41a10 10 0 0 1 19 3z" fill="#E9C27A"/>',
door:'<rect x="12" y="7" width="26" height="50" rx="2" fill="#D8C9F3"/><circle cx="32" cy="34" r="2" fill="#232C58"/><path d="M44 32h15M53 26l6 6-6 6"/>',
chew:'<circle cx="28" cy="34" r="19" fill="#F6E2B6"/><path d="M21 28v2M35 28v2"/><path d="M19 39c4 6 14 6 18 0z" fill="#fff"/><path d="M51 22l6-4M53 34h7M51 46l6 4"/>',
late:'<rect x="18" y="5" width="28" height="54" rx="5" fill="#fff"/><path d="M28 10h8"/><rect x="22" y="20" width="20" height="12" rx="6" fill="#C6CDF4"/><g fill="#232C58" stroke="none"><circle cx="27" cy="26" r="1.5"/><circle cx="32" cy="26" r="1.5"/><circle cx="37" cy="26" r="1.5"/></g><path d="M26 42h12M28 49h8" stroke-opacity=".35"/>',
towel:'<rect x="6" y="36" width="52" height="12" rx="3" fill="#fff"/><path d="M10 48v8M54 48v8"/><rect x="6" y="30" width="14" height="8" rx="4" fill="#fff"/><path d="M24 24h24l2 18H22z" fill="#BDE7F2"/><path d="M28 47v4M38 47v6M45 47v3" stroke="#5B8FD1"/>',
plan:'<rect x="10" y="12" width="44" height="42" rx="4" fill="#fff"/><path d="M10 23h44M22 7v9M42 7v9"/><path d="M26 31l12 12M38 31 26 43" stroke="#B0467A" stroke-width="4"/>',
teleport:'<path d="M28 5l4 13 13 4-13 4-4 13-4-13-13-4 13-4z" fill="#D8C9F3"/><path d="M48 36l2.5 7 7 2.5-7 2.5-2.5 7-2.5-7-7-2.5 7-2.5z" fill="#BFDCF6"/><circle cx="14" cy="48" r="3" fill="#F5C2D7"/>',
pause:'<circle cx="32" cy="33" r="23" fill="#fff"/><path d="M32 6v4M32 56v4M6 33h4M54 33h4" stroke-opacity=".4"/><path d="M25 23v20M39 23v20" stroke-width="6"/>',
mind:'<path d="M14 30a14 12 0 0 1 26-9 10 10 0 0 1 15 12 9 9 0 0 1-8 14H20a9 9 0 0 1-6-17z" fill="#D8C9F3"/><path d="M35 39s-6-3.6-6-7.6a3.2 3.2 0 0 1 6-1.4 3.2 3.2 0 0 1 6 1.4c0 4-6 7.6-6 7.6z" fill="#F5C2D7"/><circle cx="14" cy="53" r="3" fill="#D8C9F3"/><circle cx="8" cy="59" r="1.8" fill="#D8C9F3"/>',
battery:'<rect x="7" y="20" width="44" height="25" rx="4" fill="#fff"/><rect x="51" y="27" width="6" height="11" rx="1.5" fill="#fff"/><rect x="12" y="25" width="34" height="15" rx="2" fill="#9FD3A8" stroke="none"/><path d="M31 26l-5 7h7l-5 7" stroke="#fff"/>',
heart:'<path d="M32 55S9 41 9 24a11.5 11.5 0 0 1 23-5 11.5 11.5 0 0 1 23 5c0 17-23 31-23 31z" fill="#F5C2D7"/><path d="M20 22a5 5 0 0 1 4-4" stroke="#fff"/>',
homeheart:'<path d="M9 31 32 12l23 19v25H9z" fill="#F6E2B6"/><path d="M32 48s-8-4.8-8-10a4 4 0 0 1 8-1.8 4 4 0 0 1 8 1.8c0 5.2-8 10-8 10z" fill="#F5C2D7"/>',
friends:'<circle cx="22" cy="33" r="13" fill="#BDE7F2"/><circle cx="43" cy="33" r="13" fill="#F6E2B6"/><path d="M17 36c3 3 7 3 10 0M38 36c3 3 7 3 10 0M18 29v1M26 29v1M39 29v1M47 29v1"/>',
deadbat:'<rect x="7" y="20" width="44" height="25" rx="4" fill="#fff"/><rect x="51" y="27" width="6" height="11" rx="1.5" fill="#fff"/><rect x="12" y="25" width="5" height="15" rx="1" fill="#E58B8B" stroke="none"/><path d="M26 50l-4 6M34 50v6M42 50l4 6" stroke-opacity=".5"/>',
scooter:'<rect x="9" y="17" width="20" height="17" rx="2" fill="#F6E2B6"/><path d="M9 25h20" stroke-opacity=".4"/><path d="M14 46h22l6-14h7l4 14" /><path d="M45 32l-2-11h7"/><circle cx="16" cy="48" r="6" fill="#fff"/><circle cx="50" cy="48" r="6" fill="#fff"/>',
road:'<circle cx="50" cy="13" r="6" fill="#F6E2B6"/><path d="M2 34c10-9 20-9 30 0s20-9 30 0v4H2z" fill="#9FD3A8"/><path d="M20 60 28 34h8l8 26z" fill="#C6CDF4"/><path d="M32 39v3M32 46v4M32 54v4" stroke="#fff"/>',
cuddle:'<path d="M32 18s-5-3-5-6.4a2.6 2.6 0 0 1 5-1.2 2.6 2.6 0 0 1 5 1.2c0 3.4-5 6.4-5 6.4z" fill="#F5C2D7"/><circle cx="24" cy="35" r="8" fill="#F6E2B6"/><circle cx="40" cy="35" r="8" fill="#BDE7F2"/><path d="M5 42c8-6 46-6 54 0v13H5z" fill="#D8C9F3"/><path d="M14 48h36" stroke-opacity=".3"/>',
rant:'<path d="M7 11h50v29H31l-11 11V40H7z" fill="#F5C2D7"/><path d="M15 25c4-5 6 5 10 0s6 5 10 0 6 5 10 0" stroke-width="3.4"/>',
khichdi:'<path d="M38 6l-7 21" stroke-width="3.4"/><path d="M14 33c4-9 32-9 36 0" fill="#F2D27A"/><g fill="#9FD3A8" stroke="none"><circle cx="25" cy="28" r="1.8"/><circle cx="38" cy="29" r="1.8"/></g><path d="M10 33h44a22 18 0 0 1-44 0z" fill="#fff"/><path d="M22 6c-2-2 2-3 0-5M27 8c-2-2 2-3 0-5" stroke-opacity=".5"/>',
dnd:'<rect x="14" y="6" width="30" height="52" rx="2" fill="#D8C9F3"/><circle cx="38" cy="34" r="2" fill="#232C58"/><path d="M38 34l8 0"/><rect x="40" y="36" width="16" height="12" rx="2" fill="#fff"/><path d="M44 42h8" stroke-width="2.4"/><path d="M50 10h6l-6 6h6" stroke-width="2.6"/>',
checkin:'<rect x="17" y="5" width="30" height="54" rx="5" fill="#fff"/><path d="M28 10h8"/><path d="M32 40s-7-4.2-7-8.8a3.5 3.5 0 0 1 7-1.6 3.5 3.5 0 0 1 7 1.6c0 4.6-7 8.8-7 8.8z" fill="#F5C2D7"/><circle cx="47" cy="12" r="7" fill="#F5C2D7"/><path d="M47 9v3.5M47 15v.1" stroke-width="2.4"/>',
grin:'<circle cx="30" cy="34" r="20" fill="#F6E2B6"/><path d="M22 28v2M38 28v2"/><rect x="19" y="36" width="22" height="8" rx="2" fill="#fff"/><path d="M26 36v8M34 36v8" stroke-width="2"/><path d="M52 12c-3 5-3 8 0 8s3-3 0-8z" fill="#BDE7F2"/>',
pin:'<path d="M32 58S14 39 14 24a18 18 0 0 1 36 0c0 15-18 34-18 34z" fill="#F5C2D7"/><circle cx="32" cy="24" r="6.5" fill="#fff"/>',
shirt:'<path d="M22 8 8 18l6 10 6-4v32h24V24l6 4 6-10-14-10c-2 4-6 6-10 6s-8-2-10-6z" fill="#BFDCF6"/><path d="M32 16v40" stroke-opacity=".25"/><g fill="#232C58" stroke="none"><circle cx="32" cy="24" r="1.4"/><circle cx="32" cy="32" r="1.4"/></g>',
plate:'<circle cx="32" cy="33" r="19" fill="#fff"/><circle cx="32" cy="33" r="12" fill="#F6E2B6"/><path d="M8 12v40M4 12v9a4 4 0 0 0 8 0v-9M56 12c-5 4-5 17 0 21v19"/>',
nervous:'<circle cx="30" cy="34" r="20" fill="#F6E2B6"/><path d="M22 27l4 2M38 27l-4 2"/><path d="M20 42c3-3 5 3 8 0s5 3 8 0 5 3 4 1"/><path d="M50 12c-3 5-3 8 0 8s3-3 0-8zM56 22c-2 3-2 5 0 5s2-2 0-5z" fill="#BDE7F2"/>',
lazybed:'<circle cx="49" cy="15" r="7" fill="#F6E2B6"/><path d="M49 3v3M59 15h3M57 7l2-2" stroke-opacity=".5"/><rect x="6" y="36" width="52" height="13" rx="3" fill="#fff"/><path d="M6 49v7M58 49v7"/><rect x="9" y="29" width="15" height="9" rx="4.5" fill="#fff"/><path d="M24 36c6-7 26-7 34 0" fill="#D8C9F3"/>',
shop:'<rect x="11" y="26" width="42" height="30" fill="#fff"/><path d="M7 16h50l-3 12H10z" fill="#F5C2D7"/><path d="M17 16l-2 12M27 16l-1 12M37 16l1 12M47 16l2 12" stroke-opacity=".5"/><rect x="26" y="38" width="12" height="18" fill="#D8C9F3"/><path d="M15 36h7v6h-7z" fill="#BDE7F2"/>',
friends3:'<circle cx="16" cy="36" r="10" fill="#BDE7F2"/><circle cx="48" cy="36" r="10" fill="#F5C2D7"/><circle cx="32" cy="30" r="11" fill="#F6E2B6"/><path d="M27 33c3 3 7 3 10 0M28 27v1M36 27v1M12 39c2 2 6 2 8 0M44 39c2 2 6 2 8 0"/>',
sofa:'<rect x="14" y="18" width="36" height="16" rx="5" fill="#D8C9F3"/><rect x="10" y="32" width="44" height="14" rx="3" fill="#D8C9F3"/><rect x="6" y="28" width="9" height="20" rx="4" fill="#C6CDF4"/><rect x="49" y="28" width="9" height="20" rx="4" fill="#C6CDF4"/><path d="M12 48v6M52 48v6"/>',
calcheck:'<rect x="10" y="12" width="44" height="42" rx="4" fill="#fff"/><path d="M10 23h44M22 7v9M42 7v9"/><path d="m24 38 6 6 12-12" stroke="#3E9A64" stroke-width="4"/>',
confetti:'<path d="M10 56 22 22l20 20z" fill="#F6E2B6"/><path d="M16 40l8 8M19 31l13 13" stroke-opacity=".4"/><g stroke-width="3.4"><path d="M36 14l3-7" stroke="#B0467A"/><path d="M46 22l7-3" stroke="#5B8FD1"/><path d="M44 10l3 3" stroke="#3E9A64"/></g><circle cx="54" cy="34" r="3" fill="#D8C9F3"/><circle cx="30" cy="10" r="2.6" fill="#BDE7F2"/>',
flower:'<path d="M32 36v22M32 48c-6 0-10-4-11-8 5 0 9 3 11 8zM32 52c5-1 9-5 9-9-5 1-8 4-9 9z" fill="#9FD3A8"/><g fill="#F5C2D7"><circle cx="32" cy="14" r="7"/><circle cx="42" cy="22" r="7"/><circle cx="38" cy="33" r="7"/><circle cx="26" cy="33" r="7"/><circle cx="22" cy="22" r="7"/></g><circle cx="32" cy="24" r="5" fill="#F6C443"/>',
stop:'<path d="M20 58V30c0-3 5-3 5 0V14c0-3 5-3 5 0v-3c0-3 5-3 5 0v3c0-3 5-3 5 0v16c0-3 5-3 5 0v10c0 10-6 18-15 18z" fill="#F6E2B6"/>',
words:'<path d="M7 9h50v32H32l-12 12V41H7z" fill="#BFDCF6"/><path d="M32 33s-7-4.2-7-8.8a3.5 3.5 0 0 1 7-1.6 3.5 3.5 0 0 1 7 1.6c0 4.6-7 8.8-7 8.8z" fill="#F5C2D7"/>',
clock:'<circle cx="32" cy="33" r="23" fill="#fff"/><path d="M32 18v15l10 6"/><path d="M32 10v3M32 53v3M9 33h3M52 33h3" stroke-opacity=".4"/>',
broom:'<path d="M44 6 30 34"/><path d="M24 30l14 7-6 21c-6 1-16-4-20-9z" fill="#F6E2B6"/><path d="M20 46l6 3M17 41l-5 6M28 52l-3 6" stroke-opacity=".45"/>',
hug:'<path d="M32 16s-5-3-5-6.4a2.6 2.6 0 0 1 5-1.2 2.6 2.6 0 0 1 5 1.2c0 3.4-5 6.4-5 6.4z" fill="#F5C2D7"/><circle cx="24" cy="31" r="9" fill="#F6E2B6"/><circle cx="40" cy="31" r="9" fill="#BDE7F2"/><path d="M10 58c0-12 6-18 14-18s12 4 12 10M54 58c0-12-6-18-14-18-5 0-9 2-11 6" fill="#D8C9F3"/><path d="M18 50c6 4 20 4 28-2" stroke-width="3.4"/>',
coins:'<ellipse cx="32" cy="48" rx="17" ry="6" fill="#F6E2B6"/><path d="M15 48v-8c0 3 8 6 17 6s17-3 17-6v8" fill="#F6E2B6"/><ellipse cx="32" cy="40" rx="17" ry="6" fill="#F6E2B6"/><path d="M15 40v-8c0 3 8 6 17 6s17-3 17-6v8" fill="#F6E2B6"/><ellipse cx="32" cy="32" rx="17" ry="6" fill="#F6E2B6"/><path d="M28 10h10M28 15h10M33 10c4 0 4 9-1 9l6 6" stroke-width="2.6"/>',
healthheart:'<path d="M32 55S9 41 9 24a11.5 11.5 0 0 1 23-5 11.5 11.5 0 0 1 23 5c0 17-23 31-23 31z" fill="#F5C2D7"/><path d="M32 25v14M25 32h14" stroke="#fff" stroke-width="5"/>',
briefcase:'<rect x="8" y="20" width="48" height="34" rx="4" fill="#C6CDF4"/><path d="M24 20v-6h16v6M8 34h48"/><rect x="28" y="30" width="8" height="8" rx="1.5" fill="#F6E2B6"/>',
boats:'<path d="M2 50c6-4 10-4 16 0s10 4 16 0 10-4 16 0 8 3 12 1v11H2z" fill="#BDE7F2"/><path d="M5 40h18l-3 6H8z" fill="#F6E2B6"/><path d="M14 40V26l7 10" /><path d="M41 36h18l-3 6H44z" fill="#F5C2D7"/><path d="M50 36V22l7 10"/><path d="M27 33h10" stroke-dasharray="2 4" stroke-opacity=".5"/>',
house:'<path d="M8 31 32 11l24 20" /><path d="M13 27v28h38V27L32 11z" fill="#BFDCF6"/><rect x="27" y="38" width="10" height="17" fill="#fff"/><rect x="40" y="31" width="7" height="7" fill="#fff"/>',
plane:'<path d="M6 34 54 14c4-2 7 2 4 5L40 36l2 18-6 3-6-15-10 7-4-2 3-10z" fill="#fff"/><path d="M22 33l14-8" stroke-opacity=".4"/>',
chart:'<path d="M8 56h50"/><rect x="12" y="40" width="9" height="16" fill="#BDE7F2"/><rect x="26" y="32" width="9" height="24" fill="#C6CDF4"/><rect x="40" y="22" width="9" height="34" fill="#D8C9F3"/><path d="M10 30 26 18l9 6 18-14M44 10h9v9" stroke="#3E9A64"/>',
palm:'<circle cx="50" cy="14" r="6" fill="#F6E2B6"/><path d="M4 52c14-5 42-5 56 0v7H4z" fill="#F6E2B6"/><path d="M28 50c0-14 2-24 6-30" stroke-width="4"/><path d="M34 20c-4-6-14-8-20-4 8 0 14 2 20 4zM34 20c2-7 10-12 18-10-7 2-12 6-18 10zM34 20c6-2 14 2 16 8-6-4-11-6-16-8zM34 20c-6 0-12 6-12 12 3-6 7-10 12-12z" fill="#9FD3A8"/>',
backpack:'<path d="M16 26a16 16 0 0 1 32 0v28a4 4 0 0 1-4 4H20a4 4 0 0 1-4-4z" fill="#F5C2D7"/><path d="M26 12a6 6 0 0 1 12 0"/><rect x="22" y="36" width="20" height="14" rx="3" fill="#fff"/><path d="M22 42h20"/>',
candle:'<path d="M32 6c-6 8-6 13 0 15 6-2 6-7 0-15z" fill="#F6C443"/><path d="M32 21v4"/><rect x="23" y="25" width="18" height="30" rx="3" fill="#fff"/><path d="M14 56h36"/><path d="M8 34c6 0 9 5 9 10M56 34c-6 0-9 5-9 10" stroke="#3E9A64" stroke-opacity=".6"/>',
bighouse:'<path d="M4 33 26 14l22 19"/><path d="M8 29v27h36V29L26 14z" fill="#BFDCF6"/><rect x="20" y="38" width="10" height="18" fill="#fff"/><rect x="34" y="34" width="7" height="7" fill="#fff"/><path d="M52 56V40"/><circle cx="53" cy="34" r="8" fill="#9FD3A8"/>',
skyline:'<rect x="6" y="28" width="12" height="28" fill="#C6CDF4"/><rect x="18" y="12" width="14" height="44" fill="#D8C9F3"/><rect x="32" y="22" width="12" height="34" fill="#BFDCF6"/><rect x="44" y="32" width="14" height="24" fill="#F5C2D7"/><path d="M22 20h6M22 28h6M22 36h6M36 30h4M36 38h4M48 40h6" stroke-opacity=".45"/>',
globe:'<circle cx="32" cy="32" r="23" fill="#BDE7F2"/><path d="M20 16c6 4 4 10 10 12s4 10 0 14M44 14c-4 6 2 8 6 12M42 50c-2-6 4-8 6-4" fill="#9FD3A8"/><path d="M9 32h46M32 9c-10 12-10 34 0 46M32 9c10 12 10 34 0 46" stroke-opacity=".3"/>',
twohearts:'<path d="M24 50S6 39 6 26a9 9 0 0 1 18-4 9 9 0 0 1 18 4c0 13-18 24-18 24z" fill="#F5C2D7"/><path d="M42 54S30 47 30 38a6.4 6.4 0 0 1 12-3 6.4 6.4 0 0 1 12 3c0 9-12 16-12 16z" fill="#D8C9F3"/>'
};
function icon(k,cls){return '<svg class="'+(cls||"qi")+'" viewBox="0 0 64 64" aria-hidden="true"><g fill="none" stroke="#232C58" stroke-width="3" stroke-linecap="round" stroke-linejoin="round">'+(I[k]||I.heart)+'</g></svg>'}
function put(k,x,y,s,r){return '<g transform="translate('+x+' '+y+') rotate('+(r||0)+' 32 32) scale('+s+')"><g fill="none" stroke="#232C58" stroke-width="3" stroke-linecap="round" stroke-linejoin="round">'+I[k]+'</g></g>'}
var SC={
 food:'<path d="M0 92h300v28H0z" fill="#E9C27A" fill-opacity=".55"/>'+put("chai",34,34,.95,-6)+put("thali",108,14,1.32)+put("paratha",206,36,1.05,4),
 comfort:'<rect x="26" y="12" width="96" height="76" rx="4" fill="#E8F2FC" stroke="#232C58" stroke-width="3"/><path d="M74 12v76M26 50h96" stroke="#232C58" stroke-width="3"/><path d="M38 20l-4 9M56 24l-4 9M88 18l-4 9M104 30l-4 9M44 60l-4 9M96 62l-4 9" stroke="#5B8FD1" stroke-width="2.6" stroke-linecap="round"/><path d="M0 92h300v28H0z" fill="#C9B8EE" fill-opacity=".55"/>'+put("chai",136,38,.85,4)+put("movie",196,24,1.12),
 habits:'<path d="M0 92h300v28H0z" fill="#9FD3C4" fill-opacity=".5"/>'+put("laundry",28,18,1.15)+put("groceries",124,30,1)+put("broom",206,22,1.1,8),
 peeves:'<path d="M0 92h300v28H0z" fill="#E9A6C2" fill-opacity=".45"/>'+put("towel",28,28,1.25)+put("late",132,14,1.15,-8)+put("chew",208,28,1),
 memories:'<g transform="rotate(-8 80 60)"><rect x="40" y="14" width="76" height="86" rx="3" fill="#fff" stroke="#232C58" stroke-width="3"/><rect x="48" y="22" width="60" height="54" fill="#BFDCF6"/><path d="M48 76l18-22 12 12 8-8 22 18z" fill="#9FD3A8" stroke="#232C58" stroke-width="2.6" stroke-linejoin="round"/></g><path d="M0 98h300v22H0z" fill="#C9B8EE" fill-opacity=".5"/>'+put("pin",132,22,1.05,6)+put("twohearts",204,22,1.15),
 whatif:'<path d="M190 30c0-8 12-10 16-4 4-6 16-4 14 4 6 0 6 8 0 8h-30c-6 0-6-8 0-8zM40 24c0-6 9-8 12-3 3-5 12-3 11 3 5 0 5 6 0 6H40c-5 0-5-6 0-6z" fill="#fff" stroke="#232C58" stroke-width="2.4"/><path d="M0 96h300v24H0z" fill="#AFB9EF" fill-opacity=".5"/>'+put("mountains",18,34,1.15)+put("plane",120,16,1,-10)+put("globe",210,38,.95),
 us:'<path d="M0 92h300v28H0z" fill="#E9A6C2" fill-opacity=".45"/>'+put("sofa",22,36,1.15)+put("twohearts",116,10,1.3)+put("flower",212,36,1)
};
function scene(cat,cls){var c=COL[(CAT[cat]||CAT.us)[1]];return '<svg class="'+(cls||"qsc")+'" viewBox="0 0 300 120" preserveAspectRatio="xMidYMid slice" aria-hidden="true"><rect width="300" height="120" fill="'+c+'"/><rect width="300" height="120" fill="url(#qcsh)"/>'+(SC[cat]||SC.us)+'</svg>'}
function meter(n){var s="";for(var i=0;i<4;i++)s+='<i'+(i<=n?' class="on"':'')+' style="height:'+(9+i*7)+'px"></i>';return '<span class="qm" aria-hidden="true">'+s+'</span>'}

/* ---------- questions ---------- */
var QS=[
["l1","light","food","pick","Perfect Sunday breakfast?",[["Poha","poha"],["Masala dosa","dosa"],["Aloo paratha","paratha"],["Skip it, sleep in","sleep"]]],
["l2","light","comfort","pick","It's raining. What's the plan?",[["Chai and pakoda","chai"],["Walk in it","umbrella"],["Movie under a blanket","movie"],["Complain about traffic","traffic"]]],
["l3","light","habits","pick","A chore you'd happily do forever?",[["Dishes","dishes"],["Laundry","laundry"],["Groceries","groceries"],["Cooking","cooking"]]],
["l4","light","whatif","two","Mountains or beach?",[["Mountains","mountains"],["Beach","beach"]]],
["l5","light","habits","pick","Wedding function you live for?",[["Haldi","haldi"],["Sangeet","dhol"],["The food","thali"],["Leaving early","door"]]],
["l6","light","peeves","pick","Biggest pet peeve?",[["Loud chewing","chew"],["Late replies","late"],["Wet towel on the bed","towel"],["Last-minute plan changes","plan"]]],
["l7","light","whatif","pick","Superpower of choice?",[["Teleport","teleport"],["Pause time","pause"],["Read minds","mind"],["Never get tired","battery"]]],
["l8","light","us","pick","Phone at 1%. Who do you call?",[["My partner","heart"],["Mom","homeheart"],["Best friend","friends"],["No one, let it die","deadbat"]]],
["l9","light","food","two","Chai or coffee?",[["Chai","chai"],["Coffee","coffee"]]],
["l10","light","habits","scale","How much do you love dancing at weddings?",[["Not at all"],["A little"],["Quite a bit"],["First on the floor"]]],
["c1","cozy","comfort","pick","Bad day fix?",[["Food delivery","scooter"],["Long drive","road"],["Silent cuddle","cuddle"],["Rant session","rant"]]],
["c2","cozy","comfort","pick","When you're sick, you want…",[["Khichdi and fussing","khichdi"],["To be left alone","dnd"],["Check-ins every hour","checkin"],["To pretend you're fine","grin"]]],
["c3","cozy","memories","pick","From our first date, what do you remember most?",[["The place","pin"],["What we wore","shirt"],["The food","plate"],["How nervous we were","nervous"]]],
["c4","cozy","memories","scale","How much do you miss your hometown?",[["Not at all"],["A little"],["Quite a bit"],["All the time"]]],
["c5","cozy","us","pick","Best part of our weekends?",[["Lazy mornings","lazybed"],["Eating out","shop"],["Seeing friends","friends3"],["Doing nothing together","sofa"]]],
["c6","cozy","us","pick","How do you like a surprise?",[["Planned for weeks","calcheck"],["Totally spontaneous","confetti"],["Small and everyday","flower"],["No surprises, please","stop"]]],
["c7","cozy","habits","scale","How much do you enjoy hosting guests?",[["Not at all"],["A little"],["Quite a bit"],["Every weekend, please"]]],
["d1","deep","us","pick","What makes you feel most loved?",[["Kind words","words"],["Time together","clock"],["Help with things","broom"],["A hug","hug"]]],
["d2","deep","whatif","pick","Your biggest worry about the future?",[["Money","coins"],["Family's health","healthheart"],["Career","briefcase"],["Us drifting apart","boats"]]],
["d3","deep","whatif","pick","We win 1 crore. First move?",[["Buy a home","house"],["Travel","plane"],["Invest it","chart"],["Quit a job","palm"]]],
["d4","deep","us","pick","What would you most want more of, for us?",[["Time","clock"],["Adventure","backpack"],["Calm","candle"],["Help at home","broom"]]],
["d5","deep","whatif","scale","How ready do you feel for big life changes?",[["Not yet"],["Getting there"],["Mostly ready"],["Bring it on"]]],
["d6","deep","us","pick","Where do you see us in 5 years?",[["Same city, bigger home","bighouse"],["A new city","skyline"],["Abroad","globe"],["Anywhere, together","twohearts"]]]
];
var QM={};QS.forEach(function(q){QM[q[0]]={id:q[0],lv:q[1],cat:q[2],ty:q[3],t:q[4],o:q[5]}});

/* ---------- helpers ---------- */
function esc(s){return String(s==null?"":s).replace(/[&<>"']/g,function(c){return {"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]})}
function nm(k){return k==="pt"?A.pt():A.me()}
function other(k){return k==="me"?"pt":"me"}
function ini(k){return esc(nm(k).charAt(0))}
function ago(t){var s=(Date.now()-t)/1e3;if(s<60)return "just now";if(s<3600)return Math.floor(s/60)+"m ago";if(s<86400)return Math.floor(s/3600)+"h ago";var d=Math.floor(s/86400);return d===1?"yesterday":d+" days ago"}
function res(q,c){if(c.g==null)return null;if(c.g===c.a)return "match";if(q.ty==="scale"&&Math.abs(c.g-c.a)===1)return "half";return "miss"}
function pts(dk){var m=0,h=0,p=0;dk.cards.forEach(function(c){var r=res(QM[c.q],c),v=r==="match"?1:r==="half"?.5:0;if(r==="match")m++;else if(r==="half")h++;if(c.pk&&v)p+=v;});return {m:m,h:h,score:m+h*.5,bonus:p,pk:dk.cards.filter(function(c){return c.pk})[0]}}
function surprise(dk){var miss=dk.cards.filter(function(c){return res(QM[c.q],c)==="miss"});if(!miss.length)return null;var pk=miss.filter(function(c){return c.pk})[0];return pk||miss[0]}
function shuffle(a){a=a.slice();for(var i=a.length-1;i>0;i--){var j=Math.floor(Math.random()*(i+1)),t=a[i];a[i]=a[j];a[j]=t}return a}

/* ---------- storage ---------- */
/* a round as the screens use it. A guess of -1 means "guessed, you'll see at the end". */
function shape(r){var d=r.data;return {id:r.id,by:r.by===R0.me()?"me":"pt",lv:d.lv,state:d.done?"done":"sent",sent:r.at,done:d.done||0,cards:d.cards.map(function(c){return {q:c.q,a:c.a,g:c.g==null?null:c.g,why:c.why?"asked":"",rep:c.rep,rx:c.rx}})}}
function rounds(){return R0.list("round").map(shape).filter(function(d){return d.cards.every(function(c){return QM[c.q]})})}
function byId(id){var r=R0.get("round",id);return r&&shape(r)}
var DR=null;try{DR=JSON.parse(localStorage.getItem(DKEY))}catch(e){}
function saveDraft(){try{DR?localStorage.setItem(DKEY,JSON.stringify(DR)):localStorage.removeItem(DKEY)}catch(e){}}
function done(){return rounds().filter(function(d){return d.state==="done"}).length}

/* ---------- tile ---------- */
function tileStatus(){var g=0,w=0;rounds().forEach(function(d){if(d.state!=="sent")return;if(d.by==="pt")g++;else w++});
 var b=g?'<i class="t">'+g+" to guess</i>":w?"<i>"+w+" with "+esc(A.pt())+"</i>":"";
 return b?'<span class="gbs">'+b+"</span>":""}

/* ---------- the game: two choices, one question screen, one result ---------- */
var BACK=null;
function mount(root,api){
 var as="me",view="home",cur=null,busy=false,lv="light",edit=null,why=null,rxo=null,timers=[];
 root.innerHTML='<div class="dk" id="dkr"></div>';var L=rounds();
 var R=root.querySelector("#dkr");
 function $(id){return document.getElementById(id)}
 function later(f,ms){timers.push(setTimeout(f,ms))}
 function stop(){timers.forEach(clearTimeout);timers=[]}
 api.onClose(function(){stop();BACK=null});
 /* news from the other phone: the list redraws; an open result shows the new reply */
 api.onClose(R0.on("round",function(r,old,mine){L=rounds();if(mine||busy)return;if(view==="home")home();else if(view==="recap"&&cur&&why==null&&(!r||r.id===cur.id)){var d=byId(cur.id);if(d)recap(d)}}));
 function top(){var g=root.closest(".og");if(g)g.scrollTop=0;root.scrollTop=0}
 function av(k,c){return '<span class="dkav '+k+(c?" "+c:"")+'" aria-hidden="true">'+ini(k)+'</span>'}
 function pic(q,i){return q.ty==="scale"?meter(i):icon(q.o[i][1])}
 var HP="M12 20.5S3.5 15.4 3.5 9.2A4.7 4.7 0 0 1 12 6.6a4.7 4.7 0 0 1 8.5 2.6c0 6.2-8.5 11.3-8.5 11.3z";
 function hearts(d){return '<span class="dkhs" aria-hidden="true">'+d.cards.map(function(c){return '<svg viewBox="0 0 24 24" class="'+res(QM[c.q],c)+'"><path d="'+HP+'"/></svg>'}).join("")+'</span>'}
 var CK='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>',XX='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 7l10 10M17 7L7 17"/></svg>',NR='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 13c2.5-4 4.5-4 7-1.500s4.500 2.500 7-1.500"/></svg>';
 function mark(r){return '<span class="dkm '+r+'" role="img" aria-label="'+(r==="match"?"Right":r==="half"?"Close":"Wrong")+'">'+(r==="match"?CK:r==="half"?NR:XX)+'</span>'}

 /* ---------- home ---------- */
 function draft(){return DR}
 function home(){stop();view="home";cur=null;edit=null;why=null;rxo=null;busy=false;
  var ot=other(as),deep=done()>=DEEP_AT,dr=draft(),h="";
  if(dr)lv=dr.lv;if(lv==="deep"&&!deep)lv="light";
  L.filter(function(d){return d.state==="sent"&&d.by!==as}).slice(0,1).forEach(function(d){
   h+='<button class="dkc guess" data-k="guess" data-id="'+esc(d.id)+'">'+av(ot,"xl")+'<b>Guess '+esc(nm(ot))+'’s 5 answers</b><span class="dkgo">'+(d.cards[0].g!=null?"Continue":"Start")+'</span></button>'});
  h+='<div class="dkc ans">'+av(as,"xl")+'<b>Answer 5 for '+esc(nm(ot))+' to guess</b><div class="dklv" role="group" aria-label="Kind of questions">'+["light","cozy","deep"].map(function(k){var lk=k==="deep"&&!deep;
    return '<button data-k="lv" data-v="'+k+'" aria-pressed="'+(lv===k)+'"'+(lk?' class="lk" aria-label="Deep, locked"':'')+'>'+LV[k][0]+(lk?'<i></i>':'')+'</button>'}).join("")+'</div><button class="dkgo" data-k="start">'+(dr?"Continue":"Start")+'</button></div>';
  var wait=L.filter(function(d){return d.state==="sent"&&d.by===as}),past=L.filter(function(d){return d.state==="done"}).sort(function(a,b){return b.done-a.done});
  if(wait.length||past.length)h+='<p class="dkh">Rounds</p><div class="dkl">'+wait.map(function(d){return '<div class="dkr">'+av(ot)+'<b>'+esc(nm(ot))+' is guessing you</b><span class="dkw" role="img" aria-label="Waiting"><i></i><i></i><i></i></span></div>'}).join("")+
   past.map(function(d){var g=other(d.by),ask=d.by===as&&d.cards.some(function(c){return c.why==="asked"&&!c.rep});
    return '<button class="dkr" data-k="open" data-id="'+esc(d.id)+'">'+av(g)+'<b>'+(g===as?"You guessed "+esc(nm(d.by)):esc(nm(g))+" guessed you")+'</b>'+(ask?'<span class="dkask">Why?</span>':'')+'<span class="dkpt">'+pts(d).m+'/5</span></button>'}).join("")+'</div>';
  R.className="dk home";R.innerHTML=h}

 /* ---------- one screen for both jobs ---------- */
 function screen(d,i,mode){var q=QM[d.cards[i].q],c=d.cards[i],g=mode==="gs";
  R.className="dk play "+(g?"guess":"ans");
  R.innerHTML='<div class="dkbar" role="img" aria-label="Question '+(i+1)+' of 5">'+d.cards.map(function(x,n){var r=g?res(QM[x.q],x):(x.a!=null?"on":"");return '<i class="'+(r||"")+(n===i?" now":"")+'"></i>'}).join("")+'</div>'+
   '<div class="dkrole" id="dkrole">'+av(d.by)+'<b>'+(g?"What did "+esc(nm(d.by))+" pick?":"What’s true for you?")+'</b>'+(!g&&edit==null&&!d.skip?'<button data-k="skip">Skip</button>':'')+'</div>'+
   '<div class="dkq" style="--c:'+COL[CAT[q.cat][1]]+'">'+scene(q.cat,"dksc")+'<h3>'+esc(q.t)+'</h3></div>'+
   '<div class="dko">'+q.o.map(function(o,n){return '<button class="dkt'+(!g&&c.a===n?" sel":"")+'" data-k="'+mode+'" data-v="'+n+'"><span class="p">'+pic(q,n)+'</span><b>'+esc(o[0])+'</b></button>'}).join("")+'</div>'+
   (g?'<div class="dknx" id="dknx"></div>':'');busy=false}

 /* ---------- answering ---------- */
 function newDeck(lv){var used={};L.forEach(function(d){if(d.by===as)d.cards.forEach(function(c){used[c.q]=(used[c.q]||0)+1})});
  var pool=shuffle(QS.filter(function(q){return q[1]===lv})).sort(function(a,b){return (used[a[0]]||0)-(used[b[0]]||0)});
  var d={id:R0.id(),by:as,lv:lv,state:"answering",created:Date.now(),skip:false,cards:pool.slice(0,5).map(function(q){return {q:q[0],a:null,g:null,pk:false}})};
  DR=d;saveDraft();return d}
 function nextA(){return cur.cards.findIndex(function(c){return c.a==null})}
 function answer(){view="answer";var i=edit!=null?edit:nextA();if(i<0){review();return}screen(cur,i,"ans")}
 function pickAns(v){if(busy)return;busy=true;var i=edit!=null?edit:nextA();cur.cards[i].a=v;saveDraft();
  R.querySelectorAll(".dkt").forEach(function(b){b.classList.toggle("sel",+b.getAttribute("data-v")===v)});
  later(function(){edit=null;answer();top()},380)}
 function skip(){var d=cur,i=nextA();if(d.skip||busy||i<0)return;
  var pk=shuffle(QS.filter(function(q){return q[1]===d.lv&&!d.cards.some(function(c){return c.q===q[0]})}))[0];if(!pk){A.toast("No spare questions here yet");return}
  d.cards[i].q=pk[0];d.skip=true;saveDraft();answer()}
 function review(){view="review";R.className="dk review";
  R.innerHTML='<h3 class="dkbig">Send these to '+esc(nm(other(as)))+'?</h3><div class="dkl">'+cur.cards.map(function(c,i){var q=QM[c.q];
    return '<button class="dkr ans" data-k="edit" data-v="'+i+'" aria-label="Change: '+esc(q.t)+'"><span class="p">'+pic(q,c.a)+'</span><span class="x"><small>'+esc(q.t)+'</small><b>'+esc(q.o[c.a][0])+'</b></span><svg class="pen" viewBox="0 0 24 24" aria-hidden="true"><path d="M5 19l1-4L16.500 4.500l3 3L9 18z"/></svg></button>'}).join("")+'</div><button class="dkgo wide" data-k="send">Send to '+esc(nm(other(as)))+'</button>'}
 function send(){var d=cur;R0.put("round",d.id,{lv:d.lv,cards:d.cards.map(function(c){return {q:c.q,a:c.a}})});DR=null;saveDraft();view="sent";cur=null;R.className="dk sent";
  R.innerHTML='<div class="dksent">'+av(other(as),"xxl")+'<svg class="h" viewBox="0 0 24 24" aria-hidden="true"><path d="'+HP+'"/></svg></div><h3 class="dkbig">Sent to '+esc(nm(other(as)))+'!</h3><button class="dkgo wide" data-k="home">Done</button>';}

 /* ---------- guessing ---------- */
 function nextG(){return cur.cards.findIndex(function(c){return c.g==null})}
 function guess(){view="guess";var i=nextG();if(i<0){finish();return}screen(cur,i,"gs")}
 function pickGuess(v){if(busy)return;busy=true;var i=nextG(),id=cur.id;
  R.querySelectorAll(".dkt").forEach(function(b){b.classList.toggle("sel",+b.getAttribute("data-v")===v)});
  /* the answer comes back only once the guess is in */
  R0.ask("round",id,"guess",{i:i,g:v}).then(function(a){if(view==="guess"&&cur&&cur.id===id){cur=byId(id);shown(i,a.g)}},function(e){busy=false;A.why(e);if(view==="guess"&&cur&&cur.id===id){cur=byId(id)||cur;guess()}})}
 function shown(i,v){var c=cur.cards[i],q=QM[c.q],r=res(q,c);
  R.querySelectorAll(".dkt").forEach(function(b){var n=+b.getAttribute("data-v");b.disabled=true;b.classList.remove("sel");
   if(n===c.a){b.classList.add("right");b.insertAdjacentHTML("beforeend",mark("match"))}
   else if(n===v){b.classList.add(r==="half"?"near":"wrong");b.insertAdjacentHTML("beforeend",mark(r))}});
  R.querySelectorAll(".dkbar i")[i].className=r+" now";
  $("dkrole").innerHTML=av(cur.by)+'<b role="status">'+(r==="match"?"Yes! You know me.":r==="half"?"So close!":"Nope, not this time.")+'</b>';$("dkrole").classList.add(r);
  if(r==="match")try{navigator.vibrate&&navigator.vibrate([30,40,30])}catch(e){}
  var last=nextG()<0;$("dknx").innerHTML='<button class="dkgo wide" data-k="'+(last?"finish":"next")+'">'+(last?"See my score":"Next")+'</button>'}
 function finish(){recap(byId(cur.id)||cur)}

 /* ---------- result ---------- */
 function tell(act,data,then){var id=cur.id;R0.ask("round",id,act,data).then(function(){if(then)then();if(view==="recap"&&cur&&cur.id===id)recap(byId(id)||cur)},A.why)}
 function recap(d){cur=d;view="recap";busy=false;var p=pts(d),mine=d.by===as,g=other(d.by),them=mine?"You":esc(nm(d.by)),they=mine?esc(nm(g)):"You";R.className="dk recap";
  var h='<div class="dktop">'+hearts(d)+'<h3 class="dkbig">'+they+' got '+p.m+' of 5</h3></div><div class="dkl">'+d.cards.map(function(c,i){var q=QM[c.q],r=res(q,c),x="";
   if(r!=="match"){
    if(c.rep)x='<p class="dkrep">'+esc(c.rep)+'</p>';
    else if(c.why==="asked"&&mine)x=why===i?'<div class="dkwf"><textarea class="input" id="qwt" maxlength="280" aria-label="Your reason" placeholder="Because…"></textarea><button class="dkgo" data-k="whysend" data-v="'+i+'">Send</button></div>':'<button class="dkwb go" data-k="whyopen" data-v="'+i+'">'+esc(nm(g))+' asks: why?</button>';
    else if(c.why==="asked")x='<span class="dkwb off">Asked why</span>';
    else if(!mine)x='<button class="dkwb" data-k="whyask" data-v="'+i+'">Ask why</button>'}
   var rx=mine?(rxo===i?'<span class="dkrx">'+["😂","😮","🥹","❤️"].map(function(e){return '<button data-k="rx" data-v="'+i+'" data-e="'+e+'" aria-pressed="'+(c.rx===e)+'" aria-label="React '+e+'">'+e+'</button>'}).join("")+'</span>':'<button class="dkrb" data-k="rxo" data-v="'+i+'" aria-label="React">'+(c.rx||'<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="8.500"/><path d="M8.500 14c1.800 2.200 5.200 2.200 7 0M9.300 9.800v.1M14.700 9.800v.1"/></svg>')+'</button>'):(c.rx?'<span class="dkrb">'+c.rx+'</span>':"");
   return '<div class="dkr res '+r+'"><span class="p">'+pic(q,c.a)+'</span><span class="x"><small>'+esc(q.t)+'</small><b>'+them+': '+esc(q.o[c.a][0])+'</b>'+(r!=="match"?'<em>'+they+': '+esc(q.o[c.g][0])+'</em>':'')+(x||rx?'<span class="dkf">'+x+rx+'</span>':'')+'</span>'+mark(r)+'</div>'}).join("")+'</div>'+
   (mine?'<button class="dkgo wide" data-k="home">Done</button>':'<button class="dkgo wide" data-k="mine">Now you answer 5</button>');
  R.innerHTML=h;if(why!=null&&$("qwt"))$("qwt").focus()}

 BACK=function(){if(view==="home")return false;if(edit!=null){edit=null;stop();review();return true}home();top();return true};
 R.addEventListener("click",function(e){var b=e.target.closest("[data-k]");if(!b||b.disabled)return;var k=b.getAttribute("data-k"),v=b.getAttribute("data-v");
  if(k==="home"){home();top()}
  else if(k==="lv"){if(b.classList.contains("lk")){var n=DEEP_AT-done();A.toast("Deep opens after "+n+" more round"+(n>1?"s":""));return}
   lv=v;var o=draft();if(o&&o.lv!==v){DR=null;saveDraft()}home()}
  else if(k==="start"||k==="mine"){cur=draft()||newDeck(lv);answer();top()}
  else if(k==="ans")pickAns(+v);
  else if(k==="skip")skip();
  else if(k==="edit"){edit=+v;answer();top()}
  else if(k==="send"){send();top()}
  else if(k==="guess"){cur=byId(b.getAttribute("data-id"));if(cur){guess();top()}}
  else if(k==="gs")pickGuess(+v);
  else if(k==="next"){guess();top()}
  else if(k==="finish"){finish();top()}
  else if(k==="open"){why=null;rxo=null;recap(byId(b.getAttribute("data-id")));top()}
  else if(k==="whyask"){tell("why",{i:+v})}
  else if(k==="whyopen"){why=+v;recap(cur)}
  else if(k==="whysend"){var t=($("qwt").value||"").trim();if(!t){A.toast("Say something, even a little");return}tell("rep",{i:+v,text:t},function(){why=null;A.toast("Sent to "+A.pt()+".")})}
  else if(k==="rxo"){rxo=+v;recap(cur)}
  else if(k==="rx"){var c=cur.cards[+v],em=b.getAttribute("data-e");rxo=null;tell("rx",{i:+v,e:c.rx===em?null:em})}
 });
 home();
}

HD.registerGame({title:"Do you know me?",app:"round",cat:"guess",tint:"tl",wide:true,back:function(){return !!(BACK&&BACK())},mount:mount,get icon(){return tileStatus()}});
})();
