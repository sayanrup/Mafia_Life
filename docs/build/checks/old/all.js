module.exports = async (page, fail) => {
  for (const n of [1, 2, 3, 4, 5, 6, 7]) {
    await require('./p' + n + '.js')(page, msg => fail(`(p${n}) ${msg}`));
  }
};
