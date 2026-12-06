/**
 * @vitest-environment jsdom
 * Regression tests for the NoteImage setImage command (slash-menu image entry).
 * Guards the http(s)-only gate and block placement parity with the `![](url)`
 * markdown input rule.
 */
import { describe, expect, it } from 'vitest';
import { Editor } from '@tiptap/core';
import { buildEditorExtensions } from './tiptap-extensions';
import { extractPastedImageFile } from './upload-image';

function makeEditor() {
  return new Editor({
    extensions: buildEditorExtensions('test'),
    content: { type: 'doc', content: [{ type: 'paragraph' }] },
  });
}

describe('setImage command verification', () => {
  it('inserts an image block for an http(s) url on an empty block', () => {
    const ed = makeEditor();
    const ok = ed.chain().focus().setImage({ src: 'https://example.com/x.png', alt: '' }).run();
    expect(ok).toBe(true);
    const json = ed.getJSON();
    expect(JSON.stringify(json)).toContain('https://example.com/x.png');
    ed.destroy();
  });

  it('rejects javascript: urls', () => {
    const ed = makeEditor();
    const ok = ed.chain().focus().setImage({ src: 'javascript:alert(1)', alt: '' }).run();
    expect(ok).toBe(false);
    expect(JSON.stringify(ed.getJSON())).not.toContain('javascript:');
    ed.destroy();
  });

  it('inserts after a non-empty block', () => {
    const ed = new Editor({
      extensions: buildEditorExtensions('test'),
      content: {
        type: 'doc',
        content: [{ type: 'paragraph', content: [{ type: 'text', text: 'hello' }] }],
      },
    });
    const ok = ed.chain().focus().setImage({ src: 'https://example.com/y.png', alt: '' }).run();
    expect(ok).toBe(true);
    const json = ed.getJSON() as { content: Array<{ type: string }> };
    // Trailing empty paragraph is where typing continues — same shape as the
    // markdown input rule's trailing-image branch produces.
    expect(json.content.map((n) => n.type)).toEqual(['paragraph', 'image', 'paragraph']);
    ed.destroy();
  });
});

describe('NoteImage parseHTML & paste extraction', () => {
  it('strips non-http(s) image sources from pasted HTML while keeping https images', () => {
    const ed = makeEditor();
    ed.commands.setContent('<img src="data:image/png;base64,iVBORw0KGgo=" alt="bad" /><img src="blob:http://localhost/123" /><img src="javascript:alert(1)" /><img src="https://example.com/good.png" alt="good" />');
    const json = JSON.stringify(ed.getJSON());
    expect(json).not.toContain('data:image');
    expect(json).not.toContain('blob:');
    expect(json).not.toContain('javascript:');
    expect(json).toContain('https://example.com/good.png');
    ed.destroy();
  });

  it('extracts an image File from DataTransfer.files', () => {
    const file = new File([new Uint8Array([0x89, 0x50, 0x4e, 0x47])], 'clip.png', { type: 'image/png' });
    const dt = {
      files: [file],
      items: [],
      getData: () => '',
    } as unknown as DataTransfer;
    const extracted = extractPastedImageFile(dt);
    expect(extracted).toBe(file);
  });

  it('extracts an image File from base64 img tag in text/html clipboard payload', () => {
    const dt = {
      files: [],
      items: [],
      getData: (type: string) =>
        type === 'text/html' ? '<img src="data:image/png;base64,iVBORw0KGgo=" />' : '',
    } as unknown as DataTransfer;
    const extracted = extractPastedImageFile(dt);
    expect(extracted).not.toBeNull();
    expect(extracted?.type).toBe('image/png');
  });
});
