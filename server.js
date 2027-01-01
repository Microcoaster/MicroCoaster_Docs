'use strict';

const { create } = require('./src/app');
const stock = require('./src/stock');

const PORT = Number(process.env.PORT) || 25023;

if (process.env.NODE_ENV === 'production' || process.env.SHOP_URL) stock.watch();

create().listen(PORT, () => {
  console.log(`MicroCoaster Docs : http://localhost:${PORT}`);
});
