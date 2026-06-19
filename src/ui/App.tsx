/**
 * Main TUI Application — Research Agent.
 * 
 * V7 Architecture: 
 * - OpenAI Node SDK (vultrinference)
 * - Native Ink <Static> scrolling (no alternateScreen)
 * - True streaming and manual recursive tool calling
 */
import React, { useState } from 'react';
import { Box, Text, useApp, Static, useInput } from 'ink';
import TextInput from 'ink-text-input';
import { openai, getModelName } from '../services/vultr.js';
import type { ChatCompletionMessageParam } from 'openai/resources/index.js';
import { webSearch } from '../tools/web-search.js';
import { scrapePage } from '../tools/scraper.js';
import { Header, StatusBar, UserMessage, AgentMessage, SystemMessage, ToolCall, ThinkingIndicator } from './components.js';
import { theme, icons } from './theme.js';

interface ChatItem {
  id: string;
  role: 'user' | 'agent' | 'system';
  content: string;
  tools?: { name: string; status: 'running' | 'done' | 'error'; output?: string }[];
}

// Map tools for OpenAI
const tools = [
  {
    type: 'function' as const,
    function: {
      name: 'webSearch',
      description: 'Search the web for information.',
      parameters: {
        type: 'object',
        properties: { query: { type: 'string' } },
        required: ['query'],
      },
    },
  },
  {
    type: 'function' as const,
    function: {
      name: 'scrapePage',
      description: 'Scrape a URL to read its content. Use this to read the pages found in webSearch.',
      parameters: {
        type: 'object',
        properties: { url: { type: 'string' } },
        required: ['url'],
      },
    },
  },
];

export function App() {
  const { exit } = useApp();
  const [input, setInput] = useState('');
  const [isRunning, setIsRunning] = useState(false);
  
  // Historical messages stay in Static
  const [history, setHistory] = useState<ChatItem[]>([
    { id: 'init', role: 'system', content: 'Session started. Architecture V7 (OpenAI SDK + Native Scrolling).' }
  ]);
  
  // OpenAI messages array for the backend
  const [coreMessages, setCoreMessages] = useState<ChatCompletionMessageParam[]>([
    { role: 'system', content: 'You are a deep research agent. You can search the web and scrape pages. Think carefully and verify sources before answering.' }
  ]);

  // Active streaming message (dynamic)
  const [activeItem, setActiveItem] = useState<ChatItem | null>(null);

  useInput((ch, key) => {
    if (key.ctrl && ch === 'c') {
      exit();
    }
  });

  const handleSubmit = async (value: string) => {
    const text = value.trim();
    if (!text || isRunning) return;
    setInput('');
    setIsRunning(true);

    if (text === '/clear') {
       setHistory([]);
       setCoreMessages([{ role: 'system', content: 'You are a deep research agent...' }]);
       setIsRunning(false);
       return;
    }

    const newUserMsg: ChatItem = { id: `u-${Date.now()}`, role: 'user', content: text };
    const newCoreMsg: ChatCompletionMessageParam = { role: 'user', content: text };
    
    // Immediately move user message to history
    setHistory(prev => [...prev, newUserMsg]);
    
    // Build the new messages array to send
    const messagesToSend = [...coreMessages, newCoreMsg];
    setCoreMessages(messagesToSend);

    // Initialize active item
    const activeId = `a-${Date.now()}`;
    setActiveItem({ id: activeId, role: 'agent', content: '', tools: [] });

    try {
      await runAgentLoop(messagesToSend, activeId);
    } catch (e: any) {
      setHistory(prev => [...prev, { id: `err-${Date.now()}`, role: 'system', content: `Error: ${e.message}` }]);
      setActiveItem(null);
    } finally {
      setIsRunning(false);
    }
  };

  const runAgentLoop = async (messages: ChatCompletionMessageParam[], activeId: string, maxSteps = 5) => {
    let currentMessages = [...messages];
    
    for (let step = 0; step < maxSteps; step++) {
      const stream = await openai.chat.completions.create({
        model: getModelName('tier1'),
        messages: currentMessages,
        tools,
        stream: true,
      });

      let fullContent = '';
      const toolCalls = new Map<number, { id: string; name: string; arguments: string }>();

      for await (const chunk of stream) {
        const delta = chunk.choices[0]?.delta;
        
        if (delta?.content) {
          fullContent += delta.content;
          setActiveItem(prev => prev ? { ...prev, content: fullContent } : null);
        }

        if (delta?.tool_calls) {
          for (const tc of delta.tool_calls) {
            const index = tc.index;
            if (!toolCalls.has(index)) {
              toolCalls.set(index, { id: '', name: '', arguments: '' });
            }
            const current = toolCalls.get(index)!;
            if (tc.id) current.id = tc.id;
            if (tc.function?.name) current.name = tc.function.name;
            if (tc.function?.arguments) current.arguments += tc.function.arguments;
          }
        }
      }

      if (toolCalls.size > 0) {
        // Build assistant tool calls array
        const callsArr = Array.from(toolCalls.values()).map(tc => ({
          id: tc.id || `call_${Date.now()}`,
          type: 'function' as const,
          function: { name: tc.name, arguments: tc.arguments }
        }));

        currentMessages.push({
          role: 'assistant',
          content: fullContent || null,
          tool_calls: callsArr
        });

        for (const tc of toolCalls.values()) {
          setActiveItem(prev => prev ? { 
            ...prev, 
            tools: [...(prev.tools || []), { name: tc.name, status: 'running' }] 
          } : null);

          let resultString = '';
          try {
            const args = JSON.parse(tc.arguments || '{}');
            if (tc.name === 'webSearch') {
              const res = await webSearch(args.query || args.q || '', 5);
              resultString = JSON.stringify(res);
              setActiveItem(prev => updateToolStatus(prev, tc.name, 'done', `Found ${res.length} results`));
            } else if (tc.name === 'scrapePage') {
              const res = await scrapePage(args.url || '');
              if (res) {
                 resultString = res.content.substring(0, 3000);
                 setActiveItem(prev => updateToolStatus(prev, tc.name, 'done', `Scraped ${res.byteSize} bytes`));
              } else {
                 throw new Error('Returned null');
              }
            } else {
              throw new Error(`Unknown tool: ${tc.name}`);
            }
          } catch (e: any) {
            resultString = `Error: ${e.message}`;
            setActiveItem(prev => updateToolStatus(prev, tc.name, 'error', e.message));
          }

          currentMessages.push({
            role: 'tool',
            tool_call_id: tc.id || `call_${Date.now()}`,
            content: resultString,
          });
        }
      } else {
        // No tool calls, finish
        currentMessages.push({ role: 'assistant', content: fullContent });
        break; // exit step loop
      }
    }

    setCoreMessages(currentMessages);

    // Move active item to history
    setActiveItem(prev => {
      if (prev) {
         setHistory(h => [...h, prev]);
      }
      return null;
    });
  };

  const updateToolStatus = (prev: ChatItem | null, name: string, status: 'done' | 'error', output: string) => {
    if (!prev) return prev;
    const newTools = [...(prev.tools || [])];
    const lastIdx = newTools.map(t => t.name).lastIndexOf(name);
    if (lastIdx !== -1) {
      newTools[lastIdx] = { name, status, output };
    }
    return { ...prev, tools: newTools };
  };

  return (
    <Box flexDirection="column" width="100%">
      <Static items={history}>
        {msg => {
          if (msg.role === 'system') return <SystemMessage key={msg.id} content={msg.content} />;
          if (msg.role === 'user') return <UserMessage key={msg.id} content={msg.content} />;
          if (msg.role === 'agent') {
            return (
              <AgentMessage key={msg.id} content={msg.content}>
                {msg.tools?.map((t, i) => <ToolCall key={i} name={t.name} status={t.status} output={t.output} />)}
              </AgentMessage>
            );
          }
          return null;
        }}
      </Static>

      <Header />

      {activeItem && (
        <AgentMessage content={activeItem.content}>
          {activeItem.tools?.map((t, i) => <ToolCall key={i} name={t.name} status={t.status} output={t.output} />)}
          {activeItem.tools?.length && activeItem.tools[activeItem.tools.length-1].status === 'running' ? null : <ThinkingIndicator label="Streaming" />}
        </AgentMessage>
      )}

      <Box flexDirection="column" marginTop={1}>
        <StatusBar isRunning={isRunning} taskLabel={isRunning ? "Processing..." : "Ready"} model={getModelName('tier1')} />
        <Box marginTop={1} paddingX={1}>
          <Text color={theme.primary} bold>{icons.prompt} </Text>
          <TextInput
            value={input}
            onChange={setInput}
            onSubmit={handleSubmit}
            placeholder="Ask anything..."
          />
        </Box>
      </Box>
    </Box>
  );
}
