import MDEditor from "@uiw/react-md-editor";
import "@uiw/react-md-editor/markdown-editor.css";
import "@uiw/react-markdown-preview/markdown.css";
import { API_URL } from "../Constants/File";

export function AssignmentAttachments({ attachments = [], pending = [], onRemove }) {
  const images = [
    ...attachments.map((image) => ({
      key: image.fileId,
      src: `${API_URL}/attachments/${image.fileId}`,
      name: image.filename,
      removable: Boolean(onRemove),
      kind: "saved",
    })),
    ...pending.map((image) => ({
      key: image.preview,
      src: image.preview,
      name: image.file.name,
      removable: Boolean(onRemove),
      kind: "pending",
    })),
  ];

  if (!images.length) return null;

  return (
    <section className="attachment-section" aria-label="Assignment images">
      <div className="attachment-heading">
        <span className="eyebrow">Visual resources</span>
        <span className="muted-small">{images.length} {images.length === 1 ? "image" : "images"}</span>
      </div>
      <div className="attachment-grid">
        {images.map((image) => (
          <figure className="attachment" key={image.key}>
            <a href={image.src} target="_blank" rel="noreferrer" aria-label={`Open ${image.name} full size`}>
              <img src={image.src} alt={image.name} loading="lazy" />
            </a>
            <figcaption>
              <span title={image.name}>{image.name}</span>
              {image.removable && (
                <button type="button" className="text-button danger" onClick={() => onRemove(image.kind, image.key)} aria-label={`Remove ${image.name}`}>
                  Remove
                </button>
              )}
            </figcaption>
          </figure>
        ))}
      </div>
    </section>
  );
}

export default function AssignmentContent({ content }) {
  return (
    <div className="assignment-markdown" data-color-mode="light">
      <MDEditor.Markdown source={content || ""} />
    </div>
  );
}
