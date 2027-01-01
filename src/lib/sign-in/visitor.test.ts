import { expect, it } from "vitest";

import { visitorAddress } from "./visitor";

it.each([
  ["203.0.113.5", "203.0.113.5"],
  ["1.1.1.1, 203.0.113.5", "203.0.113.5"],
  ["::ffff:203.0.113.5", "203.0.113.5"],
  ["2001:db8:1:2:aaaa::1", "2001:db8:1:2"],
  ["2001:0DB8:1:2:3:4:5:6", "2001:db8:1:2"],
  ["2001:db8::1", "2001:db8:0:0"],
  ["::1", "0:0:0:0"],
  [null, "unknown"],
  ["", "unknown"],
])("reads %j as %s", (header, address) => expect(visitorAddress(header)).toBe(address));
