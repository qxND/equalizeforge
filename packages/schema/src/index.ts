import { z } from "zod";

const ZeroToOne = z.number().min(0).max(1);

export const MusicFeaturesSchema = z.object({
  bass: ZeroToOne,
  vocals: ZeroToOne,
  energy: ZeroToOne,
  brightness: ZeroToOne,
  harshness: ZeroToOne,
  dynamic_range: ZeroToOne,
});

export const VideoFeaturesSchema = z.object({
  dialogue: ZeroToOne,
  impact: ZeroToOne,
  bass: ZeroToOne,
  brightness: ZeroToOne,
  harshness: ZeroToOne,
  dynamic_range: ZeroToOne,
});

export const IntentSchema = z.discriminatedUnion("mode", [
  z.object({
    mode: z.literal("music"),
    target: z.string().min(1),
    confidence: ZeroToOne.optional().default(0.7),
    notes: z.string().optional(),
    features: MusicFeaturesSchema,
  }),
  z.object({
    mode: z.literal("video"),
    target: z.string().min(1),
    confidence: ZeroToOne.optional().default(0.7),
    notes: z.string().optional(),
    features: VideoFeaturesSchema,
  }),
]);

export type Intent = z.infer<typeof IntentSchema>;
