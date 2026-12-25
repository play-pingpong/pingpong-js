import React, { useMemo } from 'react';
import CodeMirror, { EditorState } from '@uiw/react-codemirror';
import { json } from '@codemirror/lang-json';
import { xml } from '@codemirror/lang-xml';
import { HighlightStyle, syntaxHighlighting } from '@codemirror/language';
import { Decoration, EditorView, MatchDecorator, ViewPlugin, keymap } from '@codemirror/view';
import { tags } from '@lezer/highlight';
import { graphqlLanguage } from './editorExtensions';

const highlight = syntaxHighlighting(HighlightStyle.define([
  { tag: [tags.propertyName, tags.tagName], color: 'var(--code-key)' },
  { tag: [tags.string, tags.attributeValue], color: 'var(--code-string)' },
  { tag: tags.number, color: 'var(--code-number)' },
  { tag: [tags.bool, tags.null, tags.attributeName], color: 'var(--code-keyword)' },
  { tag: tags.comment, color: 'var(--muted-foreground)' },
]));

/** Shows {{variables}} in their own colour, in any language */
const variable = Decoration.mark({ class: 'cm-variable' });
const matcher = new MatchDecorator({ regexp: /\{\{[\w.-]+\}\}/g, decoration: variable });
const variables = ViewPlugin.define((view) => ({
  decorations: matcher.createDeco(view),
  update(update) {
    this.decorations = matcher.updateDeco(update, this.decorations);
  },
}), { decorations: (plugin) => plugin.decorations });

const theme = EditorView.theme({
  '&': { height: '100%', backgroundColor: 'transparent', color: 'var(--foreground)', fontSize: 'var(--editor-text, 13px)' },
  '&.cm-focused': { outline: 'none' },
  '.cm-scroller': { fontFamily: 'var(--font-code)', lineHeight: '1.6' },
  '.cm-gutters': { backgroundColor: 'transparent', color: 'var(--muted-foreground)', borderRight: '1px solid var(--border)' },
  '.cm-lineNumbers .cm-gutterElement': { padding: '0 12px 0 16px' },
  '.cm-content': { padding: '8px 0', caretColor: 'var(--foreground)' },
  '.cm-line': { padding: '0 12px' },
  '.cm-cursor': { borderLeftColor: 'var(--foreground)' },
  '.cm-placeholder': { color: 'var(--muted-foreground)' },
  '.cm-variable, .cm-variable *': { color: 'var(--code-variable) !important' },
  '&.cm-focused .cm-selectionBackground, .cm-selectionBackground, ::selection': { backgroundColor: 'color-mix(in srgb, var(--brand) 28%, transparent) !important' },
  '.cm-panels': { backgroundColor: 'var(--popover)', color: 'var(--popover-foreground)', borderColor: 'var(--border)' },
});
const singleLineTheme = EditorView.theme({
  '&': { fontSize: '13px' },
  '.cm-content': { padding: '0' },
  '.cm-line': { padding: '0' },
  '.cm-scroller': { overflowX: 'auto', scrollbarWidth: 'none', alignItems: 'center' },
});

/** Line breaks in pasted text are left out */
const oneLine = EditorState.transactionFilter.of((change) => {
  if (change.newDoc.lines === 1) return change;
  const text = change.newDoc.toString().replace(/\s*\n\s*/g, '');
  return { changes: { from: 0, to: change.startState.doc.length, insert: text }, selection: { anchor: text.length } };
});

interface CodeEditorProps {
  value: string;
  onChange?: (value: string) => void;
  /** What a screen reader calls it */
  label: string;
  language?: 'json' | 'xml' | 'graphql' | 'text';
  placeholder?: string;
  isSingleLine?: boolean;
  wrap?: boolean;
  onEnter?: () => void;
  onPaste?: (text: string) => boolean;
  className?: string;
  editorRef?: React.RefObject<EditorView | null>;
  extensions?: React.ComponentProps<typeof CodeMirror>['extensions'];
}

/** Text with line numbers and colours. Without `onChange` it can be read and copied, not changed. */
export default function CodeEditor({ value, onChange, label, language = 'text', placeholder, isSingleLine, wrap, onEnter, onPaste, className, editorRef, extensions: more }: CodeEditorProps) {
  const callbacks = React.useRef({ onEnter, onPaste });
  callbacks.current = { onEnter, onPaste };
  const extensions = useMemo(() => [
    // The first theme wins
    ...(isSingleLine ? [singleLineTheme] : []),
    theme,
    highlight,
    variables,
    EditorView.contentAttributes.of({ 'aria-label': label }),
    ...(language === 'json' ? [json()] : language === 'xml' ? [xml()] : language === 'graphql' ? [graphqlLanguage] : []),
    ...(wrap ? [EditorView.lineWrapping] : []),
    ...(isSingleLine
      ? [
          oneLine,
          keymap.of([{ key: 'Enter', run: () => (callbacks.current.onEnter?.(), true) }]),
          EditorView.domEventHandlers({
            paste: (event) => {
              if (!callbacks.current.onPaste?.(event.clipboardData?.getData('text/plain') ?? '')) return false;
              event.preventDefault();
              return true;
            },
          }),
        ]
      : []),
    ...(more ?? []),
  ], [label, language, wrap, isSingleLine, more]);

  return (
    <CodeMirror
      value={value}
      onChange={onChange}
      readOnly={!onChange}
      theme="none"
      height={isSingleLine ? undefined : '100%'}
      className={className}
      placeholder={placeholder}
      extensions={extensions}
      onCreateEditor={(view) => editorRef && (editorRef.current = view)}
      // Tab moves on to the next field in a single line
      indentWithTab={!isSingleLine}
      basicSetup={{
        lineNumbers: !isSingleLine,
        foldGutter: false,
        highlightActiveLine: false,
        highlightActiveLineGutter: false,
        highlightSelectionMatches: false,
        syntaxHighlighting: false,
        autocompletion: false,
        closeBrackets: !isSingleLine,
        searchKeymap: !isSingleLine,
      }}
    />
  );
}
