<script lang="ts">
	import './layout.css';
	import favicon from '$lib/assets/favicon.svg';
	import { Moon, Sun } from 'lucide-svelte';

	let { children } = $props();

	let darkMode = $state(false);

	function initTheme() {
		const stored = localStorage.getItem('theme');
		if (stored) {
			darkMode = stored === 'dark';
		} else {
			darkMode = window.matchMedia('(prefers-color-scheme: dark)').matches;
		}
		updateTheme();
	}

	function toggleTheme() {
		darkMode = !darkMode;
		updateTheme();
	}

	function updateTheme() {
		document.documentElement.classList.toggle('dark', darkMode);
		localStorage.setItem('theme', darkMode ? 'dark' : 'light');
	}

	function handleSystemThemeChange(e: MediaQueryListEvent) {
		if (!localStorage.getItem('theme')) {
			darkMode = e.matches;
			updateTheme();
		}
	}

	$effect(() => {
		initTheme();
		const mediaQuery = window.matchMedia('(prefers-color-scheme: dark)');
		mediaQuery.addEventListener('change', handleSystemThemeChange);
		return () => mediaQuery.removeEventListener('change', handleSystemThemeChange);
	});
</script>

<svelte:head>
	<link rel="icon" href={favicon} />
</svelte:head>

{@render children()}

<!-- Floating Theme Toggle Button (shadcn style) -->
<button
	class="theme-toggle-btn"
	onclick={toggleTheme}
	type="button"
	title={darkMode ? 'Switch to light mode' : 'Switch to dark mode'}
	aria-label="Toggle theme"
>
	{#if darkMode}
		<Sun size={18} class="theme-icon text-amber-400" />
	{:else}
		<Moon size={18} class="theme-icon text-zinc-700" />
	{/if}
</button>

<style>
	:global(html) {
		color-scheme: light;
	}

	:global(html.dark) {
		color-scheme: dark;
	}

	.theme-toggle-btn {
		position: fixed;
		bottom: calc(1.5rem + var(--safe-area-inset-bottom));
		right: calc(1.5rem + var(--safe-area-inset-right));
		width: 42px;
		height: 42px;
		border-radius: 9999px;
		background: hsl(var(--card));
		border: 1px solid hsl(var(--border));
		color: hsl(var(--foreground));
		display: flex;
		align-items: center;
		justify-content: center;
		cursor: pointer;
		box-shadow: 0 4px 12px rgba(0, 0, 0, 0.08);
		z-index: 90;
		transition: all 0.2s var(--ease-out-expo);
	}

	.theme-toggle-btn:hover {
		transform: scale(1.08);
		background: hsl(var(--accent));
		border-color: hsl(var(--ring) / 0.3);
	}

	.theme-toggle-btn:active {
		transform: scale(0.95);
	}
</style>
