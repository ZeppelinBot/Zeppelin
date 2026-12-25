import { ComponentType, Message, TopLevelComponent, UnfurledMediaItem } from "discord.js";
import path from "path";

const videoExtensions = [".mp4", ".mkv", ".mov", ".webm"];

export interface ComponentsV2Content {
  text: string;
  imageUrl: string | null;
  thumbnailUrl: string | null;
  hasVideo: boolean;
  hasSpoiler: boolean;
}

// Discord may not have resolved the content type of an external URL yet when we receive the message
function getMediaType(media: UnfurledMediaItem): string {
  const contentType = media.data.content_type;
  if (contentType) {
    return contentType.split("/")[0];
  }

  const ext = path.extname(media.url.split(/[?#]/)[0]).toLowerCase();
  return videoExtensions.includes(ext) ? "video" : "image";
}

/**
 * Messages sent with the "components v2" flag can't have regular content or embeds. Their text and media are in
 * components instead. This function collects the parts of them that can be shown in a regular embed.
 *
 * Spoilered media and containers are left out, since embeds can't hide their images behind a spoiler.
 */
export function getComponentsV2Content(components: Message["components"]): ComponentsV2Content {
  const texts: string[] = [];
  const result: ComponentsV2Content = {
    text: "",
    imageUrl: null,
    thumbnailUrl: null,
    hasVideo: false,
    hasSpoiler: false,
  };

  const visit = (component: TopLevelComponent) => {
    switch (component.type) {
      case ComponentType.Container:
        if (component.spoiler) {
          result.hasSpoiler = true;
        } else {
          component.components.forEach(visit);
        }
        break;

      case ComponentType.TextDisplay:
        texts.push(component.content);
        break;

      case ComponentType.Section:
        component.components.forEach(visit);
        if (component.accessory.type === ComponentType.Thumbnail) {
          if (component.accessory.spoiler) {
            result.hasSpoiler = true;
          } else if (getMediaType(component.accessory.media) === "image") {
            result.thumbnailUrl ??= component.accessory.media.url;
          }
        }
        break;

      case ComponentType.MediaGallery:
        for (const item of component.items) {
          if (item.spoiler) {
            result.hasSpoiler = true;
          } else if (getMediaType(item.media) === "image") {
            result.imageUrl ??= item.media.url;
          } else if (getMediaType(item.media) === "video") {
            result.hasVideo = true;
          }
        }
        break;
    }
  };

  components.forEach(visit);
  result.text = texts.join("\n");

  return result;
}
