import type { Photo, LayoutType, CustomTemplate } from '$lib/types/photo';

// Generate a demo photo with colored background and text
export function generateDemoPhoto(index: number): string {
	const canvas = document.createElement('canvas');
	canvas.width = 1920;
	canvas.height = 1080;
	const ctx = canvas.getContext('2d');

	if (!ctx) throw new Error('Could not get canvas context');

	// Gradient backgrounds for each photo
	const gradients = [
		['#667eea', '#764ba2'],
		['#f093fb', '#f5576c'],
		['#4facfe', '#00f2fe'],
		['#43e97b', '#38f9d7']
	];

	const [color1, color2] = gradients[index % gradients.length];

	// Create gradient
	const gradient = ctx.createLinearGradient(0, 0, canvas.width, canvas.height);
	gradient.addColorStop(0, color1);
	gradient.addColorStop(1, color2);
	ctx.fillStyle = gradient;
	ctx.fillRect(0, 0, canvas.width, canvas.height);

	// Add decorative circle
	ctx.fillStyle = 'rgba(255, 255, 255, 0.1)';
	ctx.beginPath();
	ctx.arc(canvas.width * 0.8, canvas.height * 0.2, 300, 0, Math.PI * 2);
	ctx.fill();

	// Add photo number text
	ctx.fillStyle = '#ffffff';
	ctx.font = 'bold 200px sans-serif';
	ctx.textAlign = 'center';
	ctx.textBaseline = 'middle';
	ctx.fillText(`#${index + 1}`, canvas.width / 2, canvas.height / 2);

	// Add "DEMO" label
	ctx.font = 'bold 60px sans-serif';
	ctx.fillText('DEMO', canvas.width / 2, canvas.height / 2 + 150);

	return canvas.toDataURL('image/png', 0.95);
}

// Helper to load image from data URL
function loadImage(src: string): Promise<HTMLImageElement> {
	return new Promise((resolve, reject) => {
		const img = new Image();
		img.onload = () => resolve(img);
		img.onerror = reject;
		img.src = src;
	});
}

export const FRAME_COLOR_MAP: Record<string, string> = {
	white: '#ffffff',
	black: '#09090b',
	gold: '#fbbf24',
	silver: '#9ca3af',
	rose: '#fb7185',
	blue: '#60a5fa',
	green: '#34d399',
	purple: '#a78bfa'
};

export async function createPhotoStrip(
	photos: Photo[],
	layout: LayoutType,
	frameColor?: string,
	background?: string,
	customTemplate?: CustomTemplate
): Promise<string> {
	const canvas = document.createElement('canvas');
	const ctx = canvas.getContext('2d');

	if (!ctx) throw new Error('Could not get canvas context');

	const resolvedFrameColor = frameColor ? (FRAME_COLOR_MAP[frameColor] || frameColor) : undefined;

	// If Custom PNG Template is provided
	if (customTemplate) {
		canvas.width = customTemplate.width || 1200;
		canvas.height = customTemplate.height || 1800;

		// Fill background
		ctx.fillStyle = background || '#ffffff';
		ctx.fillRect(0, 0, canvas.width, canvas.height);

		const templateImg = await loadImage(customTemplate.dataUrl);

		// If overlay is underneath photos
		if (!customTemplate.overlayOnTop) {
			ctx.drawImage(templateImg, 0, 0, canvas.width, canvas.height);
		}

		// Calculate slot positions for photos
		const padding = canvas.width * 0.05;
		const headerSpace = canvas.height * 0.08;
		const footerSpace = canvas.height * 0.06;

		const availableW = canvas.width - padding * 2;
		const availableH = canvas.height - headerSpace - footerSpace - padding * 2;

		if (customTemplate.layout === 'strip-4x1') {
			// Vertical or horizontal strip based on canvas aspect ratio
			const isVertical = canvas.height >= canvas.width;
			if (isVertical) {
				const gap = padding * 0.5;
				const photoW = availableW;
				const photoH = (availableH - gap * 3) / 4;

				for (let i = 0; i < Math.min(photos.length, 4); i++) {
					const img = await loadImage(photos[i].dataUrl);
					const x = padding;
					const y = headerSpace + padding + i * (photoH + gap);
					drawCoverImage(ctx, img, x, y, photoW, photoH);
				}
			} else {
				// Horizontal strip
				const gap = padding * 0.5;
				const photoW = (availableW - gap * 3) / 4;
				const photoH = availableH;

				for (let i = 0; i < Math.min(photos.length, 4); i++) {
					const img = await loadImage(photos[i].dataUrl);
					const x = padding + i * (photoW + gap);
					const y = headerSpace + padding;
					drawCoverImage(ctx, img, x, y, photoW, photoH);
				}
			}
		} else {
			// 3x1 Strip layout
			const isVertical = canvas.height >= canvas.width;
			if (isVertical) {
				const gap = padding * 0.5;
				const photoW = availableW;
				const photoH = (availableH - gap * 2) / 3;

				for (let i = 0; i < Math.min(photos.length, 3); i++) {
					const img = await loadImage(photos[i].dataUrl);
					const x = padding;
					const y = headerSpace + padding + i * (photoH + gap);
					drawCoverImage(ctx, img, x, y, photoW, photoH);
				}
			} else {
				// Horizontal strip
				const gap = padding * 0.5;
				const photoW = (availableW - gap * 2) / 3;
				const photoH = availableH;

				for (let i = 0; i < Math.min(photos.length, 3); i++) {
					const img = await loadImage(photos[i].dataUrl);
					const x = padding + i * (photoW + gap);
					const y = headerSpace + padding;
					drawCoverImage(ctx, img, x, y, photoW, photoH);
				}
			}
		}

		// Draw PNG template frame overlay on top
		if (customTemplate.overlayOnTop !== false) {
			ctx.drawImage(templateImg, 0, 0, canvas.width, canvas.height);
		}

		return canvas.toDataURL('image/png', 0.95);
	}

	// Standard layout without custom template (300 DPI equivalent)
	const photoWidth = 1200;
	const photoHeight = 900;
	const padding = 60;
	const headerHeight = 180;
	const footerHeight = 150;

	if (layout === 'strip-4x1') {
		// Vertical 4x1 strip (600x1800 px)
		canvas.width = 600;
		canvas.height = 1800;

		// Background
		ctx.fillStyle = background || '#ffffff';
		ctx.fillRect(0, 0, canvas.width, canvas.height);

		// Frame border
		if (resolvedFrameColor) {
			ctx.strokeStyle = resolvedFrameColor;
			ctx.lineWidth = 16;
			ctx.strokeRect(8, 8, canvas.width - 16, canvas.height - 16);
		}

		// Header
		ctx.fillStyle = '#1a1a1a';
		ctx.font = 'bold 36px serif';
		ctx.textAlign = 'center';
		ctx.fillText('📸 Photo Booth', canvas.width / 2, 75);

		const paddingX = 30;
		const headerHeight = 110;
		const footerHeight = 90;
		const gap = 20;

		const availableW = canvas.width - paddingX * 2;
		const availableH = canvas.height - headerHeight - footerHeight - gap * 3;
		const photoH = availableH / 4;

		// Photos (4 vertical slots)
		for (let i = 0; i < photos.length; i++) {
			const photo = photos[i];
			const img = await loadImage(photo.dataUrl);
			const x = paddingX;
			const y = headerHeight + i * (photoH + gap);

			drawCoverImage(ctx, img, x, y, availableW, photoH);
		}

		// Footer with date
		ctx.fillStyle = '#666666';
		ctx.font = '22px sans-serif';
		ctx.fillText(new Date().toLocaleDateString(), canvas.width / 2, canvas.height - 40);
	} else {
		// Vertical 3x1 strip (600x1800 px)
		canvas.width = 600;
		canvas.height = 1800;

		// Background
		ctx.fillStyle = background || '#ffffff';
		ctx.fillRect(0, 0, canvas.width, canvas.height);

		// Frame border
		if (resolvedFrameColor) {
			ctx.strokeStyle = resolvedFrameColor;
			ctx.lineWidth = 16;
			ctx.strokeRect(8, 8, canvas.width - 16, canvas.height - 16);
		}

		// Header
		ctx.fillStyle = '#1a1a1a';
		ctx.font = 'bold 36px serif';
		ctx.textAlign = 'center';
		ctx.fillText('📸 Photo Booth', canvas.width / 2, 75);

		const paddingX = 30;
		const headerHeight = 110;
		const footerHeight = 90;
		const gap = 30; // slightly wider gap

		const availableW = canvas.width - paddingX * 2;
		const availableH = canvas.height - headerHeight - footerHeight - gap * 2;
		const photoH = availableH / 3;

		// Photos (3 vertical slots)
		for (let i = 0; i < Math.min(photos.length, 3); i++) {
			const photo = photos[i];
			const img = await loadImage(photo.dataUrl);
			const x = paddingX;
			const y = headerHeight + i * (photoH + gap);

			drawCoverImage(ctx, img, x, y, availableW, photoH);
		}

		// Footer with date
		ctx.fillStyle = '#666666';
		ctx.font = '22px sans-serif';
		ctx.fillText(new Date().toLocaleDateString(), canvas.width / 2, canvas.height - 40);
	}

	return canvas.toDataURL('image/png');
}

function drawCoverImage(
	ctx: CanvasRenderingContext2D,
	img: HTMLImageElement,
	x: number,
	y: number,
	w: number,
	h: number
) {
	const imgRatio = img.width / img.height;
	const targetRatio = w / h;
	let sx = 0,
		sy = 0,
		sw = img.width,
		sh = img.height;

	if (imgRatio > targetRatio) {
		sw = img.height * targetRatio;
		sx = (img.width - sw) / 2;
	} else {
		sh = img.width / targetRatio;
		sy = (img.height - sh) / 2;
	}

	ctx.drawImage(img, sx, sy, sw, sh, x, y, w, h);
}

export function downloadImage(dataUrl: string, filename: string) {
	const link = document.createElement('a');
	link.href = dataUrl;
	link.download = filename;
	link.click();
}

export async function downloadDoubleStripPDF(strip1DataUrl: string, strip2DataUrl: string, filename: string) {
	const img1 = await loadImage(strip1DataUrl);
	const img2 = await loadImage(strip2DataUrl);
	
	// Create a new canvas with double width (2:3 aspect ratio, since single strip is 1:3)
	const canvas = document.createElement('canvas');
	canvas.width = img1.width + img2.width;
	canvas.height = Math.max(img1.height, img2.height);
	
	const ctx = canvas.getContext('2d');
	if (!ctx) throw new Error('Could not get canvas context');
	
	// Draw the two strips side-by-side
	ctx.drawImage(img1, 0, 0);
	ctx.drawImage(img2, img1.width, 0);
	
	// Get data URL of the combined image
	const doubleStripDataUrl = canvas.toDataURL('image/png', 0.95);
	
	// Generate PDF with size 100mm x 150mm (10x15 cm, 4R)
	const { jsPDF } = await import('jspdf');
	const pdf = new jsPDF({
		orientation: 'portrait',
		unit: 'mm',
		format: [100, 150]
	});
	
	pdf.addImage(doubleStripDataUrl, 'PNG', 0, 0, 100, 150);
	pdf.save(filename);
}
