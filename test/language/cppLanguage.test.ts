import assert from 'assert'

import { cppLanguage, stringLiteral } from '../../src/language/cppLanguage.js'
import { TreeSitterSyntaxNode } from '../../src/language/types.js'

function node(text: string): TreeSitterSyntaxNode {
  return {
    type: '',
    text,
    children: [],
    startPosition: { row: 0, column: 0 },
    endPosition: { row: 0, column: 0 },
  }
}

describe('cppLanguage', () => {
  it('extracts ordinary string literals', () => {
    assert.strictEqual(stringLiteral(node('"a {uuid}"')), 'a {uuid}')
    assert.strictEqual(stringLiteral(node('"the bee\'s knees"')), "the bee's knees")
    assert.strictEqual(stringLiteral(node('"^a regexp$"')), '^a regexp$')
  })

  it('unescapes ordinary string literals', () => {
    assert.strictEqual(stringLiteral(node('"\\\\d{4}"')), '\\d{4}')
    assert.strictEqual(stringLiteral(node('"say \\"hi\\""')), 'say "hi"')
  })

  it('extracts raw string literals (with and without a custom delimiter)', () => {
    assert.strictEqual(stringLiteral(node('R"(jupiter|mars|tellus)"')), 'jupiter|mars|tellus')
    assert.strictEqual(stringLiteral(node('R"~((.*?))~"')), '(.*?)')
    assert.strictEqual(stringLiteral(node('R"(\\d{4}-\\d{2}-\\d{2})"')), '\\d{4}-\\d{2}-\\d{2}')
  })

  it('derives the parameter type name by stripping the braces', () => {
    assert.strictEqual(cppLanguage.toParameterTypeName(node('"{hardwareType_t}"')), 'hardwareType_t')
    assert.strictEqual(cppLanguage.toParameterTypeName(node('"{my custom param}"')), 'my custom param')
  })

  it('treats anchored expressions as regular expressions', () => {
    assert.deepStrictEqual(cppLanguage.toStepDefinitionExpression(node('"^a regexp$"')), /^a regexp$/)
    assert.strictEqual(cppLanguage.toStepDefinitionExpression(node('"a {uuid}"')), 'a {uuid}')
  })
})
