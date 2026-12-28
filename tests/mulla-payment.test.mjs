import assert from "node:assert/strict";
import test from "node:test";

import { checkPhone } from "../src/lib/mulla-payment.ts";

test("only numbers of the selected provider are accepted", () => {
  for (const phone of ["0781234567", "+250 791 234 567", "250781234567", "781234567"]) assert.equal(checkPhone("MTN_RW", phone), null, phone);
  for (const phone of ["0721234567", "+250731234567"]) assert.equal(checkPhone("AIRTEL_RW", phone), null, phone);
  for (const phone of ["", "0731234567", "078123456", "07812345678", "+254781234567"]) assert.match(checkPhone("MTN_RW", phone), /078/, phone);
  assert.match(checkPhone("AIRTEL_RW", "0781234567"), /072/);
});
