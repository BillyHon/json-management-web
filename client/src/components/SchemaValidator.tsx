import { useEffect, useState } from "react";
import Ajv from "ajv";
import type { OnMount } from "@monaco-editor/react";

type EditorInstance = Parameters<OnMount>[0];
type MonacoInstance = Parameters<OnMount>[1];

const ajv = new Ajv({ allErrors: true, strict: false });

interface SchemaValidatorProps {
  content: string;
  editor: EditorInstance | null;
  monaco: MonacoInstance | null;
}

export function SchemaValidator({ content, editor, monaco }: SchemaValidatorProps) {
  const [schema, setSchema] = useState('{\n  "type": "object"\n}');
  const [errors, setErrors] = useState<string[]>([]);
  const [schemaError, setSchemaError] = useState("");

  useEffect(() => {
    if (!monaco || !editor) return;

    const model = editor.getModel();
    if (!model) return;

    let parsedSchema: unknown;
    try {
      parsedSchema = JSON.parse(schema);
      setSchemaError("");
    } catch {
      setSchemaError("Invalid JSON Schema");
      monaco.editor.setModelMarkers(model, "json-schema", []);
      setErrors([]);
      return;
    }

    let parsedContent: unknown;
    try {
      parsedContent = JSON.parse(content);
    } catch {
      setErrors(["Current JSON is invalid"]);
      monaco.editor.setModelMarkers(model, "json-schema", []);
      return;
    }

    try {
      const valid = ajv.validate(parsedSchema as object, parsedContent);
      if (valid) {
        setErrors([]);
        monaco.editor.setModelMarkers(model, "json-schema", []);
      } else {
        const errMsgs = (ajv.errors ?? []).map(
          (e) => `${e.instancePath || "/"} ${e.message}`
        );
        setErrors(errMsgs);
        const markers = errMsgs.map((msg) => ({
          severity: monaco.MarkerSeverity.Error,
          message: msg,
          startLineNumber: 1,
          startColumn: 1,
          endLineNumber: 1,
          endColumn: 1,
        }));
        monaco.editor.setModelMarkers(model, "json-schema", markers);
      }
    } catch {
      setSchemaError("Invalid JSON Schema");
    }
  }, [content, schema, editor, monaco]);

  return (
    <div className="flex flex-col gap-4">
      <div>
        <label className="text-xs font-semibold text-surface-500 uppercase tracking-wider block mb-2">
          JSON Schema
        </label>
        <textarea
          value={schema}
          onChange={(e) => setSchema(e.target.value)}
          className="w-full h-40 text-xs font-mono bg-white border border-surface-200 rounded-lg p-3 resize-none focus:outline-none focus:ring-2 focus:ring-primary-500/20 focus:border-primary-500 transition-all"
          spellCheck={false}
        />
        {schemaError && (
          <p className="text-xs text-red-600 mt-1.5 flex items-center gap-1">
            <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <circle cx="12" cy="12" r="10" />
              <line x1="15" y1="9" x2="9" y2="15" />
              <line x1="9" y1="9" x2="15" y2="15" />
            </svg>
            {schemaError}
          </p>
        )}
      </div>
      <div>
        <label className="text-xs font-semibold text-surface-500 uppercase tracking-wider block mb-2">
          Validation Result
        </label>
        {errors.length === 0 && !schemaError ? (
          <div className="flex items-center gap-2 text-xs text-emerald-700 bg-emerald-50 border border-emerald-200 px-3 py-2.5 rounded-lg">
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
              <path d="M22 11.08V12a10 10 0 1 1-5.93-9.14" />
              <polyline points="22 4 12 14.01 9 11.01" />
            </svg>
            JSON is valid against the schema
          </div>
        ) : (
          <div className="space-y-1.5">
            {errors.map((e, i) => (
              <div
                key={i}
                className="text-xs text-red-700 bg-red-50 border border-red-200 px-3 py-2 rounded-lg flex items-start gap-2"
              >
                <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="flex-shrink-0 mt-0.5">
                  <circle cx="12" cy="12" r="10" />
                  <line x1="12" y1="8" x2="12" y2="12" />
                  <line x1="12" y1="16" x2="12.01" y2="16" />
                </svg>
                <span>{e}</span>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
