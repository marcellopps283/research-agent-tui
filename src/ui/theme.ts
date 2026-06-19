/**
 * Theme system for the Research Agent TUI.
 * 
 * Inspired by:
 * - Claude Code's semantic color system (60+ vars, 3 modes)
 * - OpenCode's JSON theme system (catppuccin, tokyonight)  
 * - Hermes Agent's skin system
 * 
 * Default: Catppuccin Mocha (dark, high contrast, widely adopted)
 */

// ─── Catppuccin Mocha Palette ────────────────────────────────────────
export const catppuccin = {
  rosewater: '#f5e0dc',
  flamingo:  '#f2cdcd',
  pink:      '#f5c2e7',
  mauve:     '#cba6f7',
  red:       '#f38ba8',
  maroon:    '#eba0ac',
  peach:     '#fab387',
  yellow:    '#f9e2af',
  green:     '#a6e3a1',
  teal:      '#94e2d5',
  sky:       '#89dceb',
  sapphire:  '#74c7ec',
  blue:      '#89b4fa',
  lavender:  '#b4befe',
  text:      '#cdd6f4',
  subtext1:  '#bac2de',
  subtext0:  '#a6adc8',
  overlay2:  '#9399b2',
  overlay1:  '#7f849c',
  overlay0:  '#6c7086',
  surface2:  '#585b70',
  surface1:  '#45475a',
  surface0:  '#313244',
  base:      '#1e1e2e',
  mantle:    '#181825',
  crust:     '#11111b',
} as const;

// ─── Semantic Theme (maps palette → UI roles) ────────────────────────
export const theme = {
  // Brand
  primary:       catppuccin.mauve,
  secondary:     catppuccin.sapphire,
  accent:        catppuccin.peach,

  // Message roles
  user:          catppuccin.green,
  agent:         catppuccin.lavender,
  system:        catppuccin.overlay1,
  error:         catppuccin.red,
  warning:       catppuccin.yellow,
  success:       catppuccin.green,
  info:          catppuccin.sky,

  // UI Chrome
  border:        catppuccin.surface1,
  borderActive:  catppuccin.mauve,
  borderTool:    catppuccin.sapphire,   // Codex CLI uses cyan for tool borders
  muted:         catppuccin.overlay0,
  dimmed:        catppuccin.surface2,
  text:          catppuccin.text,
  subtext:       catppuccin.subtext0,

  // Tool calls (following Codex CLI pattern: peach name + cyan border)
  toolName:      catppuccin.peach,
  toolBorder:    catppuccin.sapphire,
  toolOutput:    catppuccin.subtext1,

  // Agent states (following Claude Code's StatusBar phases)
  thinking:      catppuccin.mauve,
  searching:     catppuccin.sapphire,
  reading:       catppuccin.teal,
  writing:       catppuccin.green,
  
  // Subagent colors (following Claude Code's multi-color subagent scheme)
  subagentColors: [
    catppuccin.mauve,
    catppuccin.blue,
    catppuccin.green,
    catppuccin.yellow,
    catppuccin.peach,
    catppuccin.pink,
    catppuccin.teal,
  ] as readonly string[],
} as const;

// ─── Unicode Symbols ─────────────────────────────────────────────────
// Tested across Windows Terminal, iTerm2, Kitty, Alacritty
export const icons = {
  // Status indicators
  success:     '✔',
  error:       '✘',
  warning:     '⚠',
  info:        'ℹ',
  pending:     '○',
  active:      '●',

  // Prompt (following Claude Code / Codex CLI convention)
  prompt:      '❯',
  promptSub:   '│',
  
  // Agent identity
  agent:       '◆',
  thinking:    '◇',
  
  // Tool calls (following Codex CLI: ▸ for tool items)
  tool:        '▸',
  toolDone:    '▸',
  subagent:    '⊹',

  // Structural
  separator:   '─',
  bullet:      '•',
  verticalBar: '│',
  corner:      '╰',
  treeItem:    '├',
  treeLast:    '╰',
} as const;
