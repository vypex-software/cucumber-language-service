import { Language, TreeSitterSyntaxNode } from './types.js'

/**
 * Language support for cwt-cucumber (https://github.com/ThoSe1990/cwt-cucumber),
 * a C++ BDD framework.
 *
 * Step definitions are declared with the STEP / GIVEN / WHEN / THEN macros:
 *
 *   GIVEN(a_unique_function_name, "a {color} ball")
 *   {
 *     // ...
 *   }
 *
 * Custom parameter types are declared with the CUSTOM_PARAMETER macro, where the
 * second argument is the (brace-wrapped) parameter name and the third is the
 * regular expression:
 *
 *   CUSTOM_PARAMETER(color_param, "{color}", R"(red|green|blue)", "a colour")
 *   {
 *     // ...
 *   }
 *
 * Because the preprocessor is not run, tree-sitter parses these macros as plain
 * C++ call expressions (`call_expression` inside an `expression_statement`). The
 * trailing `{ ... }` body dangles as an unrelated `compound_statement`, which
 * makes the translation unit report an error, but tree-sitter's error recovery
 * keeps the call expressions we query fully intact.
 */
export const cppLanguage: Language = {
  toParameterTypeName(node) {
    // The name is the brace-wrapped key, e.g. "{color}" -> color
    return stripBraces(stringLiteral(node))
  },
  toParameterTypeRegExps(node) {
    return stringLiteral(node)
  },
  toStepDefinitionExpression(node) {
    const text = stringLiteral(node)
    const hasRegExpAnchors = text[0] == '^' || text[text.length - 1] == '$'
    return hasRegExpAnchors ? new RegExp(text) : text
  },

  defineParameterTypeQueries: [
    `(expression_statement
      (call_expression
        function: (identifier) @keyword
        arguments: (argument_list
          (identifier)
          (string_literal) @name
          [
            (string_literal) @expression
            (raw_string_literal) @expression
          ]))
      (#eq? @keyword "CUSTOM_PARAMETER")) @root
    `,
  ],
  defineStepDefinitionQueries: [
    `(expression_statement
      (call_expression
        function: (identifier) @keyword
        arguments: (argument_list
          (identifier)
          (string_literal) @expression))
      (#match? @keyword "^(STEP|GIVEN|WHEN|THEN)$")) @root
    `,
  ],
  snippetParameters: {
    int: { type: 'int', name: 'i' },
    float: { type: 'float', name: 'f' },
    word: { type: 'std::string' },
    string: { type: 'std::string', name: 's' },
    double: { type: 'double', name: 'd' },
    bigdecimal: { type: 'std::string', name: 'bigDecimal' },
    byte: { type: 'uint8_t', name: 'b' },
    short: { type: 'short', name: 's' },
    long: { type: 'long', name: 'l' },
    biginteger: { type: 'std::string', name: 'bigInteger' },
    '': { type: 'std::string', name: 'arg' },
  },
  defaultSnippetTemplate: `
{{ keyword }}({{ #underscore }}{{ expression }}{{ /underscore }}, "{{ expression }}")
{
    // {{ blurb }}
}
`,
}

/**
 * Extracts the textual content of a C++ string literal node, handling both
 * ordinary ("...") and raw (R"delim( ... )delim") string literals, including the
 * optional character-type prefixes (u8, u, U, L).
 */
export function stringLiteral(node: TreeSitterSyntaxNode | null): string {
  if (node === null) throw new Error('node cannot be null')
  const text = node.text

  // Raw string literal: (u8|u|U|L)?R"delimiter( ...content... )delimiter"
  const rawMatch = /^(?:u8|u|U|L)?R"([^(]*)\(/.exec(text)
  if (rawMatch) {
    const delimiter = rawMatch[1]
    const start = rawMatch[0].length
    const end = text.length - (delimiter.length + 2) // closing )delimiter"
    return text.slice(start, end)
  }

  // Ordinary string literal: strip the optional prefix, the surrounding quotes,
  // then unescape the common C escape sequences.
  const open = text.indexOf('"')
  return unescape(text.slice(open + 1, text.length - 1))
}

function stripBraces(s: string): string {
  return s.replace(/^\{/, '').replace(/\}$/, '')
}

function unescape(s: string): string {
  return s.replace(/\\(["\\nt])/g, (_, c) => {
    switch (c) {
      case 'n':
        return '\n'
      case 't':
        return '\t'
      default:
        return c // " or \
    }
  })
}
