import { ZeppelinPluginDocs } from "../../types.js";
import { trimPluginDescription } from "../../utils.js";
import { zAutomodConfig } from "./types.js";

export const automodPluginDocs: ZeppelinPluginDocs = {
  type: "stable",
  configSchema: zAutomodConfig,

  prettyName: "Automod",
  description: trimPluginDescription(`
      Allows specifying automated actions in response to triggers. Example use cases include word filtering and spam prevention.
  `),
  configurationGuide: trimPluginDescription(`
      The automod plugin is very customizable. For a full list of available triggers, actions, and their options, see Config schema at the bottom of this page.    
    
      ### Simple word filter
      Removes any messages that contain the word 'banana' and sends a warning to the user.
      Moderators (level >= 50) are ignored by the filter based on the override.
      
      ~~~yml
      automod:
        config:
          rules:
            my_filter:
              triggers:
              - match_words:
                  words: ['banana']
                  case_sensitive: false
                  only_full_words: true
              actions:
                clean: true
                warn:
                  reason: 'Do not talk about bananas!'
        overrides:
        - level: '>=50'
          config:
            rules:
              my_filter:
                enabled: false
      ~~~
      
      ### Spam detection
      This example includes 2 filters:
      
      - The first one is triggered if a user sends 5 messages within 10 seconds OR 3 attachments within 60 seconds.
        The messages are deleted and the user is muted for 5 minutes.
      - The second filter is triggered if a user sends more than 2 emoji within 5 seconds.
        The messages are deleted but the user is not muted.
      
      Moderators are ignored by both filters based on the override.
      
      ~~~yml
      automod:
        config:
          rules:
            my_spam_filter:
              triggers:
              - message_spam:
                  amount: 5
                  within: 10s
              - attachment_spam:
                  amount: 3
                  within: 60s
              actions:
                clean: true
                mute:
                  duration: 5m
                  reason: 'Auto-muted for spam'
            my_second_filter:
              triggers:
              - emoji_spam:
                  amount: 2
                  within: 5s
              actions:
                clean: true
        overrides:
        - level: '>=50'
          config:
            rules:
              my_spam_filter:
                enabled: false
              my_second_filter:
                enabled: false
      ~~~
      
      ### Custom status alerts
      This example sends an alert any time a user with a matching custom status sends a message.
      
      ~~~yml
      automod:
        config:
          rules:
            bad_custom_statuses:
              triggers:
              - match_words:
                  words: ['banana']
                  match_custom_status: true
              actions:
                alert:
                  channel: "473087035574321152"
                  text: |-
                    Bad custom status on user <@!{user.id}>:
                    {matchSummary}
      ~~~

      ### Combining multiple triggers
      The \`and\` trigger lets you require several triggers to match before the rule fires.

      ~~~yml
      automod:
        config:
          rules:
            suspicious_links:
              triggers:
              - and:
                  triggers:
                  - match_words:
                      words: ['free nitro', 'airdrop']
                  - match_links:
                      include_domains: ['example.com']
              actions:
                clean: true
                warn:
                  reason: 'Potential scam link'
      ~~~

      ### Negating a trigger
      Use \`not\` to require a trigger *not* to match. This is useful for deny-by-default rules or allowlists.
      \`not\` only matches messages and accepts \`any_message\`, \`match_words\`, \`match_invites\`, \`match_attachment_type\` and \`match_mime_type\`.
      \`and\` accepts the same triggers plus \`match_regex\`, \`match_links\`, \`has_attachments\` and \`not\`.

      ~~~yml
      automod:
        config:
          rules:
            only_invite_links:
              triggers:
                - and:
                    triggers:
                      - match_links:
                          only_real_links: true
                          include_words: ['http']  # catch any real link
                      - not:
                          trigger:
                            match_invites:
                              allow_group_dm_invites: false
                              exclude_invite_codes: []  # matches any invite code
              actions:
                clean: true
                warn:
                  reason: 'Only Discord invite links are allowed'
      ~~~

      ### Combining \`and\` + \`not\`
      This pattern is useful for "allowlists with exceptions" or more fine-grained filtering.

      ~~~yml
      automod:
        config:
          rules:
            allow_trusted_links_only:
              triggers:
              - and:
                  triggers:
                  - match_links:
                      include_domains: ['example.com']
                  - not:
                      trigger:
                        match_words:
                          words: ['beta', 'free']
              actions:
                clean: true
                warn:
                  reason: 'Only approved links without banned keywords are allowed'
      ~~~
  `),
};
