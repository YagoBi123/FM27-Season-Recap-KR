// ft-opp-v1 (PC 베네치아 2-2: the quick card said '볼로냐', FM's list said 'BOL' → both cards in 경기 뒤 소식): FM's result names the
// opponent differently from the fixture → still ONE result card, the quick one swapped. usage: node ft3_test.js <live dir> [port]
process.env.FT_OPP2 = 'MIL'; process.argv[3] = process.argv[3] || '27267'; require('./ft2_test.js');
