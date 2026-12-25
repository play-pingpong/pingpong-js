import { StateField } from '@uiw/react-codemirror';
import { HighlightStyle, StreamLanguage, syntaxHighlighting } from '@codemirror/language';
import { Decoration, EditorView, WidgetType, type DecorationSet } from '@codemirror/view';
import { tags } from '@lezer/highlight';

class Note extends WidgetType {
  constructor(private text: string) { super(); }
  eq(other: Note) { return other.text === this.text; }
  toDOM() {
    return Object.assign(document.createElement('div'), { className: 'cm-complaint-note', textContent: this.text });
  }
}

/** Marks the lines that a server complained about, with what it said */
export function complaintMarks(list: { from: number; message: string }[]) {
  const field: StateField<DecorationSet> = StateField.define({
    create: ({ doc }) => {
      const byLine = new Map<number, string[]>();
      // The text can have changed since these were found
      for (const { from, message } of list.filter((item) => item.from <= doc.length)) {
        const { number } = doc.lineAt(from);
        byLine.set(number, [...(byLine.get(number) ?? []), ...(message ? [message] : [])]);
      }
      return Decoration.set([...byLine].flatMap(([number, messages]) => {
        const line = doc.line(number);
        return [
          Decoration.line({ class: 'cm-complaint' }).range(line.from),
          ...(messages.length ? [Decoration.widget({ widget: new Note(messages.join(' ')), block: true, side: 1 }).range(line.to)] : []),
        ];
      }), true);
    },
    update: (marks, change) => marks.map(change.changes),
    provide: (own) => EditorView.decorations.from(own),
  });
  return [field, EditorView.theme({
    '.cm-complaint, .cm-complaint-note': { backgroundColor: 'var(--destructive-muted)' },
    '.cm-complaint-note': { padding: '2px 12px 4px', color: 'var(--destructive)', fontFamily: 'var(--font-sans)' },
  })];
}

/** Calls back when a value in JSON is clicked once, and not when text is selected */
export function valueClicks(onClick: (position: number, view: EditorView) => void) {
  let timer: ReturnType<typeof setTimeout> | undefined;
  return [
    syntaxHighlighting(HighlightStyle.define([{ tag: [tags.string, tags.number, tags.bool, tags.null], class: 'cm-value' }])),
    EditorView.theme({ '.cm-value': { cursor: 'pointer' }, '.cm-value:hover': { textDecoration: 'underline', textUnderlineOffset: '3px' } }),
    EditorView.domEventHandlers({
      click: (event, view) => {
        clearTimeout(timer);
        if (event.detail !== 1 || !(event.target as Element).closest('.cm-value')) return;
        const position = view.posAtCoords({ x: event.clientX, y: event.clientY });
        // A second click selects the word instead
        if (position !== null) timer = setTimeout(() => view.state.selection.main.empty && onClick(position, view), 200);
      },
    }),
  ];
}

const WORDS = /^(query|mutation|subscription|fragment|on)\b/;
/** Colours for GraphQL. It doesn't check the query, because only the server knows its fields. */
export const graphqlLanguage = StreamLanguage.define<{ isBlock: boolean }>({
  startState: () => ({ isBlock: false }),
  token: (stream, state) => {
    if (state.isBlock || stream.match('"""')) {
      state.isBlock = !stream.match(/^[^]*?"""/);
      if (state.isBlock) stream.skipToEnd();
      return 'string';
    }
    if (stream.eatSpace()) return null;
    if (stream.match(/^#.*/)) return 'comment';
    if (stream.match(/^"(?:\\.|[^"\\])*"?/)) return 'string';
    if (stream.match(/^\$\w+/)) return 'number';
    if (stream.match(/^-?\d+(?:\.\d+)?/)) return 'number';
    if (stream.match(/^@\w+/)) return 'attributeName';
    if (stream.match(WORDS)) return 'propertyName';
    if (stream.match(/^(true|false|null)\b/)) return 'bool';
    if (!stream.match(/^\w+/)) stream.next();
    return null;
  },
});
