/*
 * Acoustic Calculator – short explanations behind the "?" buttons.
 * match: labels (form fields and result boxes) that get the explanation.
 */
(function (root) {
  'use strict';
  root.GLOSSARY = [
    { match: /RT60|^Reverberation time/i, title: 'Reverberation time (RT60)', text: 'The time that sound stays in the room after the source stops: the time to become 60 dB quieter. Long time = echoing room. Short time = clear speech.' },
    { match: /flow resistivity/i, title: 'Flow resistivity', text: 'How hard it is to blow air through the material. Light, fluffy wool has a low value. Dense wool boards have a high value. The data sheet gives it, sometimes as “AFr” or in kPa·s/m² (1 kPa·s/m² = 1000 Pa·s/m²).' },
    { match: /flow resistance/i, title: 'Flow resistance', text: 'How hard it is to blow air through this layer or fabric. If you can easily breathe through a fabric, its value is low.' },
    { match: /^NRC/, title: 'NRC', text: 'One number for how much sound a product absorbs, used in North America. 0 = no absorption, 1 = full absorption. It is the mean at 250, 500, 1000 and 2000 Hz, so it says nothing about bass.' },
    { match: /^αw/, title: 'αw (“alpha-w”)', text: 'One number for how much sound a product absorbs, used in Europe. 0 = no absorption, 1 = full absorption. Letters after it show extra absorption: L = low, M = middle, H = high pitches. Classes go from A (best) to E.' },
    { match: /^SAA/, title: 'SAA', text: 'The modern form of NRC: the mean of 12 narrow bands from 200 to 2500 Hz.' },
    { match: /^Class$/, title: 'Absorption class', text: 'A letter from A (absorbs most) to E (absorbs little), from the αw value.' },
    { match: /peak absorption/i, title: 'Peak absorption', text: 'The best value in the curve and its pitch. 0.90 means that 90 % of the sound energy at that pitch is absorbed.' },
    { match: /^resonance|^resonance f|resonance, lumped/i, title: 'Resonance frequency', text: 'The pitch at which this absorber works best. Low number = bass. Middle C on a piano is about 262 Hz.' },
    { match: /quarter-wave/i, title: 'Quarter-wave frequency', text: 'A rule of thumb: a wool absorber works well above the pitch where its total depth is a quarter of the sound wave.' },
    { match: /open area/i, title: 'Open area', text: 'The part of the panel surface that is holes or slots. A small open area moves the absorption to lower pitches.' },
    { match: /incident sound/i, title: 'Direction of the sound', text: 'In a room, sound hits a panel from all directions: keep “All directions”. “Straight on” is for a comparison with a laboratory tube test.' },
    { match: /cavity has partitions/i, title: 'Partitions', text: 'Dividers behind the panel, like an egg box. They stop sound from travelling sideways in the cavity.' },
    { match: /cavity depth|air cavity/i, title: 'Cavity depth', text: 'The space between the back of the panel and the wall. A deeper cavity absorbs lower pitches.' },
    { match: /porous model/i, title: 'Porous model', text: 'The published formula for wool and foam. Miki is a corrected version of Delany & Bazley and behaves better at low pitches. The difference is usually small.' },
    { match: /centre to centre|hole spacing|slot pitch/i, title: 'Spacing', text: 'Measure from the middle of one hole (or slot) to the middle of the next one.' },
    { match: /schroeder/i, title: 'Schroeder frequency', text: 'Below this pitch, single room resonances are more important than the reverberation time. It is usually the “boomy” range of small rooms.' },
    { match: /absorption to add|absorption area|^A per|^Total,/i, title: 'Absorption area (m²)', text: '1 m² is the same as 1 m² of a perfect absorber, such as an open window. 10 m² of a panel with 0.8 absorption gives 8 m².' },
    { match: /porosity/i, title: 'Porosity', text: 'The part of the material that is air. Mineral wool is more than 90 % air.' },
    { match: /diffusion coefficient/i, title: 'Diffusion coefficient', text: 'How evenly the surface spreads sound. 0 = like a mirror, 1 = evenly in all directions.' },
    { match: /design frequency/i, title: 'Design frequency', text: 'The lowest pitch at which the diffuser works well. A lower pitch needs deeper wells.' },
    { match: /flat-surface/i, title: 'Flat-surface frequency', text: 'At this pitch the diffuser reflects like a flat wall. Keep it above the range that you need.' },
    { match: /prime number/i, title: 'Prime number N', text: 'The number of wells in the pattern. 7 is a common choice. A larger number spreads sound better, but is more work.' },
    { match: /lowest mode/i, title: 'Lowest mode', text: 'The lowest pitch at which the room itself resonates. Long rooms resonate lower.' },
    { match: /maximum area for treatment/i, title: 'Maximum area', text: 'How much of the walls and ceiling you want to cover. Solutions that need more go to the end of the list.' },
  ];
  root.GLOSSARY.find = (label) => root.GLOSSARY.filter((g) => g.match.test(label))[0] || null;
})(this);
