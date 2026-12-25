import test from "ava";
import { Client, ComponentType, Message, MessageFlags } from "discord.js";
import { createStarboardEmbedFromMessage } from "./createStarboardEmbedFromMessage.js";

const client = new Client({ intents: [] });

function createMessage(data: object): Message {
  // The constructor is private in discord.js's types
  const msg: Message = Reflect.construct(Message, [
    client,
    {
      id: "175928847299117063",
      channel_id: "2",
      author: { id: "3", username: "Bot", discriminator: "0", avatar: null },
      timestamp: "2026-01-01T00:00:00.000Z",
      content: "",
      embeds: [],
      attachments: [],
      ...data,
    },
  ]);
  Object.defineProperty(msg, "channel", { value: { name: "general" } });
  return msg;
}

const createComponentsV2Message = (components: object[]) =>
  createMessage({ flags: MessageFlags.IsComponentsV2, components });

const text = (content: string) => ({ type: ComponentType.TextDisplay, content });
const media = (name: string, contentType?: string) => ({
  url: `https://example.com/${name}`,
  content_type: contentType,
});
const gallery = (...items: object[]) => ({ type: ComponentType.MediaGallery, items });
const container = (components: object[], spoiler = false) => ({ type: ComponentType.Container, components, spoiler });

test("createStarboardEmbedFromMessage(): regular content and attachments", (t) => {
  const embed = createStarboardEmbedFromMessage(
    createMessage({
      content: "hello",
      attachments: [{ id: "4", filename: "a.png", url: "https://example.com/a.png" }],
    }),
    false,
  );
  t.is(embed.description, "hello");
  t.is(embed.image?.url, "https://example.com/a.png");
});

test("createStarboardEmbedFromMessage(): components v2 text, image and thumbnail", (t) => {
  const embed = createStarboardEmbedFromMessage(
    createComponentsV2Message([
      text("Top"),
      container([
        {
          type: ComponentType.Section,
          components: [text("**Author**"), text("Post text")],
          accessory: { type: ComponentType.Thumbnail, media: media("author.png", "image/png") },
        },
        { type: ComponentType.Separator },
        gallery(
          { media: media("clip.mp4", "video/mp4") },
          { media: media("1.png", "image/png") },
          { media: media("2.png", "image/png") },
        ),
        {
          type: ComponentType.ActionRow,
          components: [{ type: ComponentType.Button, style: 5, label: "Open", url: "https://example.com" }],
        },
      ]),
    ]),
    false,
  );
  t.is(embed.description, "Top\n**Author**\nPost text");
  t.is(embed.image?.url, "https://example.com/1.png");
  t.is(embed.thumbnail?.url, "https://example.com/author.png");
  t.deepEqual(embed.fields, []);
});

test("createStarboardEmbedFromMessage(): components v2 with only a video", (t) => {
  const embed = createStarboardEmbedFromMessage(
    createComponentsV2Message([gallery({ media: media("clip.mp4", "video/mp4") })]),
    false,
  );
  t.is(embed.description, undefined);
  t.is(embed.image, undefined);
  t.is(embed.fields[0].value, "*Message contains a video*");
});

test("createStarboardEmbedFromMessage(): components v2 spoilers are not shown", (t) => {
  const embed = createStarboardEmbedFromMessage(
    createComponentsV2Message([
      text("Visible"),
      gallery({ media: media("secret.png", "image/png"), spoiler: true }),
      container([text("Secret"), gallery({ media: media("secret2.png", "image/png") })], true),
    ]),
    false,
  );
  t.is(embed.description, "Visible");
  t.is(embed.image, undefined);
  t.is(embed.fields.length, 1);
  t.is(embed.fields[0].value, "*Message contains spoilers*");
});

test("createStarboardEmbedFromMessage(): components v2 media without a content type", (t) => {
  const video = createStarboardEmbedFromMessage(
    createComponentsV2Message([gallery({ media: media("clip.mp4?tag=1") })]),
    false,
  );
  t.is(video.image, undefined);
  t.is(video.fields[0].value, "*Message contains a video*");

  const image = createStarboardEmbedFromMessage(
    createComponentsV2Message([gallery({ media: media("picture?format=jpg") })]),
    false,
  );
  t.is(image.image?.url, "https://example.com/picture?format=jpg");
});
