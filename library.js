// Ready-made decks people can add with one click.
const LIBRARY = [
  { id: 'sports', name: 'Sports rules trivia', cards: [
    ['F1: points for winning a race?', '25'],
    ['F1: which flag ends the race?', 'The chequered flag'],
    ['F1: what does a yellow flag mean?', 'Danger ahead: slow down, no overtaking'],
    ['F1: what did DRS stand for?', 'Drag Reduction System'],
    ['NBA: players per team on the court?', '5'],
    ['NBA: length of one quarter?', '12 minutes'],
    ['NFL: points for a touchdown?', '6'],
    ['NFL: points for a field goal?', '3'],
    ['NFL: points for a safety?', '2'],
    ['Soccer: players per team on the field?', '11'],
    ['Soccer: length of a match (regular time)?', '90 minutes (two halves of 45)'],
    ['Cricket: players per side?', '11'],
    ['Cricket: what is a "century"?', '100 runs by one batter in an innings'],
    ['Cricket: ball over the boundary without bouncing scores…', '6 runs'],
  ] },
  { id: 'capitals', name: 'World capitals', cards: [
    ['France', 'Paris'], ['Germany', 'Berlin'], ['Japan', 'Tokyo'], ['Canada', 'Ottawa'], ['Australia', 'Canberra'],
    ['Brazil', 'Brasília'], ['India', 'New Delhi'], ['China', 'Beijing'], ['Russia', 'Moscow'], ['Egypt', 'Cairo'],
    ['Kenya', 'Nairobi'], ['Nigeria', 'Abuja'], ['Mexico', 'Mexico City'], ['Argentina', 'Buenos Aires'], ['Spain', 'Madrid'],
    ['Italy', 'Rome'], ['Turkey', 'Ankara'], ['Saudi Arabia', 'Riyadh'], ['South Korea', 'Seoul'], ['Thailand', 'Bangkok'],
    ['Vietnam', 'Hanoi'], ['Pakistan', 'Islamabad'], ['New Zealand', 'Wellington'], ['Switzerland', 'Bern'], ['Norway', 'Oslo'],
    ['Peru', 'Lima'], ['Chile', 'Santiago'], ['Morocco', 'Rabat'],
  ].map(([c, a]) => [`Capital of ${c}?`, a]) },
  { id: 'elements', name: 'Periodic table: first 20', cards: [
    ['H', 'Hydrogen'], ['He', 'Helium'], ['Li', 'Lithium'], ['Be', 'Beryllium'], ['B', 'Boron'], ['C', 'Carbon'], ['N', 'Nitrogen'],
    ['O', 'Oxygen'], ['F', 'Fluorine'], ['Ne', 'Neon'], ['Na', 'Sodium'], ['Mg', 'Magnesium'], ['Al', 'Aluminium'], ['Si', 'Silicon'],
    ['P', 'Phosphorus'], ['S', 'Sulfur'], ['Cl', 'Chlorine'], ['Ar', 'Argon'], ['K', 'Potassium'], ['Ca', 'Calcium'],
  ].map(([s, n], i) => [`Element ${s} (number ${i + 1})?`, n]) },
  { id: 'spanish', name: 'Spanish: first words', cards: [
    ['hello', 'hola'], ['thank you', 'gracias'], ['please', 'por favor'], ['goodbye', 'adiós'], ['water', 'agua'],
    ['food', 'comida'], ['house', 'casa'], ['dog', 'perro'], ['cat', 'gato'], ['book', 'libro'], ['school', 'escuela'],
    ['today', 'hoy'], ['tomorrow', 'mañana'], ['yesterday', 'ayer'], ['red', 'rojo'], ['big', 'grande'], ['small', 'pequeño'],
    ['to eat', 'comer'], ['to drink', 'beber'], ['friend', 'amigo / amiga'],
  ].map(([en, es]) => [`Spanish for "${en}"?`, es]) },
  { id: 'vocab', name: 'SAT vocabulary starter', cards: [
    ['ubiquitous', 'found everywhere'], ['ephemeral', 'lasting a very short time'], ['benevolent', 'kind, wanting to help'],
    ['meticulous', 'very careful about details'], ['pragmatic', 'practical, focused on what works'], ['candid', 'honest and direct'],
    ['lucid', 'clear and easy to understand'], ['diligent', 'hard-working and careful'], ['ambiguous', 'open to more than one meaning'],
    ['concise', 'short and clear'], ['resilient', 'recovers quickly from problems'], ['scrutinize', 'examine closely'],
  ].map(([w, m]) => [`Meaning of "${w}"?`, m]) },
];
if (typeof module !== 'undefined') module.exports = LIBRARY;
