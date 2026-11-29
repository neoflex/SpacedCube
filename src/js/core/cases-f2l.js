// SpacedCube core. No DOM: runs in the browser and in Node (tests).
// The 41 F2L cases for the front-right slot (cross on the bottom, white; yellow on top, green in front).
//
// The cases are every position of the white-green-orange corner and the green-orange edge with the cross and
// the other three slots solved, counted once per U turn: 24 with both pieces in the top layer, 6 with
// the corner in the top layer and the edge in the slot, 6 the other way round, 5 with both in the slot.
// Numbered by group, then by length. Each algorithm is a short solution of its case from R, U and F
// triggers (double turns only where they save two moves), checked against a search over up to three
// triggers; the tests check that the 41 rows give the 41 cases. Many people solve F2L their own way: any solution as short counts.

export const F2L_DEF = {
  name: 'F2L', kind: 'f2l', stripCols: 21, first: '1',
  label: (id) => 'F2L ' + id,
  GROUPS: [
    'Basic inserts',
    'Both in the top layer, white on the side',
    'Both in the top layer, white on top',
    'Corner in the top layer, edge in the slot',
    'Corner in the slot, edge in the top layer',
    'Both in the slot',
  ],
  RAW: [
    ['1', 'Basic inserts', "F' U' F"],
    ['2', 'Basic inserts', "R U R'"],
    ['3', 'Basic inserts', "U R U' R'"],
    ['4', 'Basic inserts', "U' F' U F"],
    ['5', 'Both in the top layer, white on the side', "R U2 R' U2 R U' R'"],
    ['6', 'Both in the top layer, white on the side', "R U' R' d R' U' R"],
    ['7', 'Both in the top layer, white on the side', "R U' R' U2 F' U' F"],
    ['8', 'Both in the top layer, white on the side', "F' U F U2 R U R'"],
    ['9', 'Both in the top layer, white on the side', "U' R U R' U2 R U' R'"],
    ['10', 'Both in the top layer, white on the side', "U F' U' F U2 F' U F"],
    ['11', 'Both in the top layer, white on the side', "U F' U2 F U2 F' U F"],
    ['12', 'Both in the top layer, white on the side', "U' R U R' U R U R'"],
    ['13', 'Both in the top layer, white on the side', "U' R U2 R' U F' U' F"],
    ['14', 'Both in the top layer, white on the side', "U F' U2 F U' R U R'"],
    ['15', 'Both in the top layer, white on the side', "U F' U F U' F' U' F"],
    ['16', 'Both in the top layer, white on the side', "U' R U' R' U R U R'"],
    ['17', 'Both in the top layer, white on top', "R U2 R' U' R U R'"],
    ['18', 'Both in the top layer, white on top', "F' U2 F U F' U' F"],
    ['19', 'Both in the top layer, white on top', "U R U2 R' U R U' R'"],
    ['20', 'Both in the top layer, white on top', "U' F' U2 F U' F' U F"],
    ['21', 'Both in the top layer, white on top', "R U' R' U2 R U R'"],
    ['22', 'Both in the top layer, white on top', "F' U F U2 F' U' F"],
    ['23', 'Both in the top layer, white on top', "U2 R2 U2 R' U' R U' R2"],
    ['24', 'Both in the top layer, white on top', "F U R U' R' F' R U' R'"],
    ['25', 'Corner in the top layer, edge in the slot', "R U' R' F' U2 F"],
    ['26', 'Corner in the top layer, edge in the slot', "R U R' d R' U' R"],
    ['27', 'Corner in the top layer, edge in the slot', "U' R U' R' U2 R U' R'"],
    ['28', 'Corner in the top layer, edge in the slot', "U R U R' U2 R U R'"],
    ['29', 'Corner in the top layer, edge in the slot', "U F' U' F U' R U R'"],
    ['30', 'Corner in the top layer, edge in the slot', "R U R' U' R U R' U' R U R'"],
    ['31', 'Corner in the slot, edge in the top layer', "R U' R' F' U' F"],
    ['32', 'Corner in the slot, edge in the top layer', "R U' R' U R U' R'"],
    ['33', 'Corner in the slot, edge in the top layer', "R U2 R' F' U2 F"],
    ['34', 'Corner in the slot, edge in the top layer', "R U R' U' R U R'"],
    ['35', 'Corner in the slot, edge in the top layer', "U' R' F R F' R U R'"],
    ['36', 'Corner in the slot, edge in the top layer', "U R U' R' F R' F' R"],
    ['37', 'Both in the slot', "R U' R' U' R U R' U2 R U' R'"],
    ['38', 'Both in the slot', "R U' R' U R U2 R' U R U' R'"],
    ['39', 'Both in the slot', "R U2 R' U R U2 R' U F' U' F"],
    ['40', 'Both in the slot', "R U' R' F' U F U2 F' U' F"],
    ['41', 'Both in the slot', "F' U F R U' R' U2 R U R'"],
  ],
  NICK: {},
  // Basic inserts first, then the groups in order: each builds on the moves of the ones before.
  INTRO_ORDER: Array.from({ length: 41 }, (_, i) => String(i + 1)),
  sortIds: (ids) => ids.sort((a, b) => Number(a) - Number(b)),
};
