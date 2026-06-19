/**
 * UI Components for the Research Agent TUI.
 * 
 * V6 Architecture: Alternate Screen, Flexbox, ink-markdown-es
 */
import React from 'react';
import { Box, Text, Spacer } from 'ink';
import Spinner from 'ink-spinner';
import Markdown from 'ink-markdown-es';
import { theme, icons } from './theme.js';

// ═══════════════════════════════════════════════════════════════════════
//  HEADER — Compact and Elegant (Claude Code Style)
// ═══════════════════════════════════════════════════════════════════════
export function Header({ version = '0.6.0' }: { version?: string }) {
  return (
    <Box height={1} width="100%" justifyContent="space-between" paddingX={1}>
      <Box>
        <Text color={theme.primary} bold>◆ Research Agent</Text>
        <Text color={theme.dimmed}> {icons.bullet} </Text>
        <Text color={theme.muted}>v{version}</Text>
      </Box>
      <Box>
        <Text color={theme.dimmed} dimColor>↑↓ scroll | esc pause | ctrl+c exit</Text>
      </Box>
    </Box>
  );
}

// ═══════════════════════════════════════════════════════════════════════
//  MESSAGES — Using ink-markdown-es for AgentMessage
// ═══════════════════════════════════════════════════════════════════════

export function UserMessage({ content }: { content: string }) {
  return (
    <Box marginTop={1} paddingX={1}>
      <Text color={theme.user} bold>{icons.prompt} </Text>
      <Text color={theme.text}>{content}</Text>
    </Box>
  );
}

export function QueuedMessage({ content }: { content: string }) {
  return (
    <Box marginTop={1} paddingX={1}>
      <Text color={theme.muted}>{icons.prompt} </Text>
      <Text color={theme.muted} dimColor>{content}</Text>
      <Text color={theme.dimmed} dimColor>  (queued)</Text>
    </Box>
  );
}

export function AgentMessage({ content, children }: { 
  content?: string;
  children?: React.ReactNode;
}) {
  return (
    <Box flexDirection="column" marginTop={1} paddingX={1}>
      <Text color={theme.agent} bold>{icons.agent} Agent</Text>
      {children}
      {content && (
        <Box marginLeft={2} marginTop={1}>
          <Markdown theme="one-dark-pro">{content}</Markdown>
        </Box>
      )}
    </Box>
  );
}

export function SystemMessage({ content }: { content: string }) {
  return (
    <Box paddingX={1}>
      <Text color={theme.system} dimColor>  {icons.bullet} {content}</Text>
    </Box>
  );
}

// ═══════════════════════════════════════════════════════════════════════
//  TOOL CALLS — Codex CLI cyan bordered boxes
// ═══════════════════════════════════════════════════════════════════════

export function ToolCall({ name, status, output }: {
  name: string;
  status: 'running' | 'done' | 'error';
  output?: string;
}) {
  const isError = status === 'error';
  const isRunning = status === 'running';
  const borderColor = isError ? theme.error : isRunning ? theme.toolBorder : theme.dimmed;
  const labelColor = isError ? theme.error : theme.toolName;

  return (
    <Box 
      flexDirection="column" 
      borderStyle="round" 
      borderColor={borderColor}
      paddingX={1}
      marginLeft={2}
      marginTop={1}
    >
      <Box>
        <Text color={labelColor} bold>{icons.tool} {name}</Text>
        {isRunning && (
          <Text color={theme.searching}>  <Spinner type="dots" /></Text>
        )}
      </Box>
      {output && !isRunning && (
        <Text color={isError ? theme.error : theme.toolOutput} dimColor>
          {output.length > 500 ? output.substring(0, 500) + '...' : output}
        </Text>
      )}
    </Box>
  );
}

// ═══════════════════════════════════════════════════════════════════════
//  THINKING INDICATOR — Pulsing Neon
// ═══════════════════════════════════════════════════════════════════════

export function ThinkingIndicator({ label = 'Thinking' }: { label?: string }) {
  return (
    <Box marginLeft={2} marginTop={1}>
      <Text color={theme.thinking}><Spinner type="dots" /> </Text>
      <Text color={theme.thinking} italic>{label}...</Text>
    </Box>
  );
}

export function SubagentStatus({ name, task, index = 0 }: { 
  name: string; 
  task: string; 
  index?: number;
}) {
  const color = theme.subagentColors[index % theme.subagentColors.length];
  return (
    <Box marginLeft={2} marginTop={1}>
      <Text color={color}>{icons.subagent} </Text>
      <Text color={color} bold>{name}</Text>
      <Text color={theme.muted}> {icons.separator} </Text>
      <Text color={theme.subtext}>{task}</Text>
    </Box>
  );
}

// ═══════════════════════════════════════════════════════════════════════
//  STATUS BAR — Fixed footer
// ═══════════════════════════════════════════════════════════════════════

export function StatusBar({ isRunning, taskLabel, model, tokens }: {
  isRunning: boolean;
  taskLabel: string;
  model?: string;
  tokens?: number;
}) {
  return (
    <Box 
      width="100%" 
      paddingX={1} 
      borderStyle="single" 
      borderColor={theme.dimmed}
      borderBottom={false}
      borderLeft={false}
      borderRight={false}
      flexDirection="row"
    >
      <Box flexGrow={1}>
        {isRunning ? (
          <>
            <Text color={theme.searching}><Spinner type="dots" /></Text>
            <Text color={theme.searching}> {taskLabel}</Text>
          </>
        ) : (
          <Text color={theme.success}>{icons.success} Ready</Text>
        )}
      </Box>
      <Box>
        {model && (
          <>
            <Text color={theme.muted}>{model}</Text>
            <Text color={theme.dimmed}> {icons.bullet} </Text>
          </>
        )}
        {tokens !== undefined && (
          <Text color={theme.muted}>{tokens.toLocaleString()} tokens</Text>
        )}
      </Box>
    </Box>
  );
}
