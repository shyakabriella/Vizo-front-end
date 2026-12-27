import { z } from "zod";

import { compositionOptionSchema } from "./composition-contract";
import { customizationSchema } from "./customization-contract";

export const professionalSnapshotSchema = z.strictObject({
  version: z.literal(1),
  option: compositionOptionSchema,
  customization: customizationSchema,
});

export type ProfessionalSnapshot =
  z.infer<typeof professionalSnapshotSchema>;
