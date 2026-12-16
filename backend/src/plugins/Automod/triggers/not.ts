import { z } from "zod";
import { AutomodTriggerBlueprint, AutomodTriggerMatchResult, automodTrigger } from "../helpers.js";

interface NotTriggerMatchResultExtra {
  triggerNames: string[];
}

interface CreateNotTriggerOpts {
  getAvailableTriggers: () => Record<string, AutomodTriggerBlueprint<any, any>>;
}

// Message triggers whose "no match" reliably means the message does not match.
// Spam, role, and mod action triggers have side effects or apply to other events, and
// match_regex/match_links/has_attachments can miss without checking (regex timeouts, failed lookups, no bounds set),
// which would make `not` match.
export const notChildTriggerNames = [
  "any_message",
  "match_words",
  "match_invites",
  "match_attachment_type",
  "match_mime_type",
];

export function createNotTrigger({ getAvailableTriggers }: CreateNotTriggerOpts) {
  const triggers = getAvailableTriggers();
  const schemaShape: Record<string, z.ZodTypeAny> = {};
  for (const triggerName of notChildTriggerNames) {
    schemaShape[triggerName] = triggers[triggerName].configSchema;
  }

  const subTriggerSchema = z
    .strictObject(schemaShape)
    .partial()
    .refine((val) => Object.values(val).some((v) => v !== undefined), {
      message: "Not trigger must specify at least one trigger",
    });

  return automodTrigger<NotTriggerMatchResultExtra>()({
    configSchema: z.object({
      trigger: subTriggerSchema,
    }),

    async match({ ruleName, pluginData, context, triggerConfig }) {
      // Only messages can be checked for a non-match; other events (joins, mod actions, etc.) never match
      if (!context.message) {
        return null;
      }

      const definedEntries = Object.entries(triggerConfig.trigger).filter(([, v]) => v !== undefined);
      if (definedEntries.length < 1) {
        return null;
      }

      const testedNames: string[] = [];

      for (const [subTriggerName, subTriggerConfig] of definedEntries) {
        const subTrigger = getAvailableTriggers()[subTriggerName];
        if (!subTrigger) {
          continue;
        }

        testedNames.push(subTriggerName);

        const subMatch = await subTrigger.match({
          ruleName,
          pluginData,
          context,
          triggerConfig: subTriggerConfig,
        });

        if (subMatch) {
          return null;
        }
      }

      if (testedNames.length === 0) {
        return null;
      }

      const result: AutomodTriggerMatchResult<NotTriggerMatchResultExtra> = {
        extra: {
          triggerNames: testedNames,
        },
      };

      return result;
    },

    async renderMatchInformation({ matchResult }) {
      const names = matchResult.extra.triggerNames;
      if (names.length === 1) {
        return `Did not match ${names[0]}`;
      }

      return `Did not match any of: ${names.join(", ")}`;
    },
  });
}
