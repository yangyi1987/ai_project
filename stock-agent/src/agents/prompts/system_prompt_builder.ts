import type { StructuredToolInterface } from '@langchain/core/tools'
import { SystemMessage } from '@langchain/core/messages'

export function generateToolDescriptions(tools: StructuredToolInterface[]): string[] {
    let descriptions: string[] = []
    const disallowedSet = new Set<string>([])

    for(const tool of tools) {
        if(disallowedSet.has(tool.name)) continue
        const toolDescription = `- ${tool.name}: ${tool.description}\n`
        descriptions.push(toolDescription)
        disallowedSet.add(tool.name)
    }

    return descriptions
}


export function buildSystemPromptContent(template: string, toolDescriptionLines: string[], additionalInstructions?: string) {
    const toolsDescription = toolDescriptionLines.join('\n')

    let content: string;
    if(template.includes('{tool_description}')) {
        content = template.replace('{tool_description}', toolsDescription)
    } else {
        content = template + `\n\n 以下是*当前*可用的工具（可以使用如下工具获取）：\n${toolsDescription}`
    }

    if(additionalInstructions) {
        content = content + `\n\n ${additionalInstructions}`
    }
    return content
}

export function createSystemMessage(
    systemPromptTemplate: string,
    tools: StructuredToolInterface[],
    userProvidedPrompt?: boolean,
    additionalInstructions?: string
) {
    
    if(userProvidedPrompt) {
        return new SystemMessage(systemPromptTemplate)
    }

    const toolDescriptions = generateToolDescriptions(tools)
    const systemMessageContent = buildSystemPromptContent(systemPromptTemplate, toolDescriptions, additionalInstructions)
    
    return new SystemMessage({ content: systemMessageContent })
}