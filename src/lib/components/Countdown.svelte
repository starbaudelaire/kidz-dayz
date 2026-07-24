<script lang="ts">
	import { onMount } from 'svelte';
	import { Camera, Sparkles } from 'lucide-svelte';

	interface Props {
		count?: number;
		onComplete?: () => void;
	}

	let { count = 3, onComplete = () => {} }: Props = $props();

	let current = $state(0);
	let show = $state(false);
	let phase = $state<'countdown' | 'flash'>('countdown');

	function start() {
		current = count;
		show = true;
		phase = 'countdown';

		const interval = setInterval(() => {
			current--;
			if (current < 0) {
				clearInterval(interval);
				phase = 'flash';
				// Brief studio camera flash effect
				setTimeout(() => {
					show = false;
					onComplete();
				}, 200);
			}
		}, 1000);
	}

	onMount(() => {
		start();
	});
</script>

{#if show}
	<div class="countdown-overlay" class:flash={phase === 'flash'}>
		<!-- No dark opaque backdrop so user can see camera preview clearly! -->

		{#if phase === 'countdown'}
			{#if current > 0}
				{#key current}
					<div class="countdown-display">
						<div class="ring-pulse"></div>
						<div class="ring-progress"></div>
						<div class="countdown-number">
							{current}
						</div>
					</div>
				{/key}
			{:else}
				<div class="countdown-capture">
					<div class="capture-icon">
						<Camera size={32} strokeWidth={2.5} />
					</div>
					<div class="capture-sparkles">
						<Sparkles size={18} />
					</div>
				</div>
			{/if}

			<div class="countdown-badge">
				{#if current > 0}
					<span>Get Ready! 📸</span>
				{:else}
					<span>Say Cheese! ✨</span>
				{/if}
			</div>
		{/if}
	</div>
{/if}

<style>
	.countdown-overlay {
		position: absolute;
		inset: 0;
		display: flex;
		flex-direction: column;
		align-items: flex-start;
		justify-content: flex-start;
		padding: 1.25rem;
		gap: 0.5rem;
		z-index: 200;
		pointer-events: none;
		transition: background-color 0.15s ease-out;
	}

	/* Studio Flash Effect on capture */
	.countdown-overlay.flash {
		background-color: rgba(255, 255, 255, 0.95) !important;
		backdrop-filter: brightness(1.5);
	}

	.countdown-display {
		position: relative;
		display: flex;
		align-items: center;
		justify-content: center;
		width: 90px;
		height: 90px;
		background: rgba(0, 0, 0, 0.7);
		backdrop-filter: blur(8px);
		border-radius: 50%;
		border: 1px solid rgba(255, 255, 255, 0.15);
		box-shadow: 0 8px 32px rgba(0, 0, 0, 0.3);
	}

	.ring-pulse {
		position: absolute;
		inset: -8px;
		border-radius: 50%;
		border: 2px solid rgba(255, 255, 255, 0.4);
		animation: pulseExpand 1s ease-out infinite;
	}

	.ring-progress {
		position: absolute;
		inset: 0;
		border-radius: 50%;
		border: 4px solid hsl(var(--primary));
		border-top-color: transparent;
		animation: ringSpin 1s linear infinite;
		box-shadow: 0 0 15px rgba(0, 0, 0, 0.2);
	}

	@keyframes pulseExpand {
		0% {
			transform: scale(0.9);
			opacity: 0.9;
		}
		100% {
			transform: scale(1.25);
			opacity: 0;
		}
	}

	@keyframes ringSpin {
		to {
			transform: rotate(360deg);
		}
	}

	.countdown-number {
		position: relative;
		z-index: 2;
		font-family: var(--font-sans);
		font-size: 3rem;
		font-weight: 800;
		color: #ffffff;
		line-height: 1;
		text-shadow: 0 2px 8px rgba(0, 0, 0, 0.5);
		animation: popIn 0.35s var(--ease-out-back);
	}

	@keyframes popIn {
		0% {
			transform: scale(0.5);
			opacity: 0;
		}
		70% {
			transform: scale(1.1);
		}
		100% {
			transform: scale(1);
			opacity: 1;
		}
	}

	.countdown-capture {
		position: relative;
		display: flex;
		align-items: center;
		justify-content: center;
		width: 90px;
		height: 90px;
		border-radius: 50%;
		background: rgba(0, 0, 0, 0.85);
		backdrop-filter: blur(8px);
		color: white;
		border: 2px solid rgba(255, 255, 255, 0.3);
		box-shadow: 0 8px 32px rgba(0, 0, 0, 0.4);
		animation: popIn 0.25s var(--ease-out-expo);
	}

	.capture-icon {
		color: white;
	}

	.capture-sparkles {
		position: absolute;
		top: -6px;
		right: -6px;
		color: #f59e0b;
		animation: floatSparkle 0.4s ease-out;
	}

	@keyframes floatSparkle {
		from {
			transform: scale(0) rotate(-45deg);
		}
		to {
			transform: scale(1) rotate(0);
		}
	}

	.countdown-badge {
		font-family: var(--font-sans);
		font-size: 0.875rem;
		font-weight: 700;
		color: #ffffff;
		padding: 0.4rem 1rem;
		background: rgba(0, 0, 0, 0.8);
		border-radius: 9999px;
		backdrop-filter: blur(8px);
		border: 1px solid rgba(255, 255, 255, 0.2);
		box-shadow: 0 4px 16px rgba(0, 0, 0, 0.2);
		animation: slideUp 0.3s ease-out;
		text-align: center;
		width: max-content;
	}

	@keyframes slideUp {
		from {
			opacity: 0;
			transform: translateY(8px);
		}
		to {
			opacity: 1;
			transform: translateY(0);
		}
	}
</style>
