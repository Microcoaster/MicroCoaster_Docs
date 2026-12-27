'use strict';

const { create } = require('./src/app');

const PORT = Number(process.env.PORT) || 25023;

create().listen(PORT, () => {
  console.log(`MicroCoaster Docs : http://localhost:${PORT}`);
});
