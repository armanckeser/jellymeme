/**
 * Opens the device's share sheet with the file. 'failed' when the browser has none for it, or refused because
 * the tap was too long ago. Browsers only offer one on https and localhost.
 */
export async function shareFile(file: File): Promise<'shared' | 'closed' | 'failed'> {
  if (!navigator.canShare?.({ files: [file] })) return 'failed'
  try {
    await navigator.share({ files: [file] })
    return 'shared'
  } catch (error) {
    return (error as Error).name === 'AbortError' ? 'closed' : 'failed'
  }
}

/** Browsers only take PNG on the clipboard, so a JPG is redrawn as one. */
export async function toPng(image: Blob): Promise<Blob> {
  if (image.type === 'image/png') return image
  const bitmap = await createImageBitmap(image)
  const canvas = Object.assign(document.createElement('canvas'), { width: bitmap.width, height: bitmap.height })
  canvas.getContext('2d')!.drawImage(bitmap, 0, 0)
  return new Promise((resolve, reject) =>
    canvas.toBlob((png) => (png ? resolve(png) : reject(new Error('No PNG'))), 'image/png'),
  )
}

/** The Clipboard API only exists on https and localhost; a plain-http home address needs the old way. */
export async function copyText(text: string): Promise<void> {
  if (navigator.clipboard) return navigator.clipboard.writeText(text)
  const field = Object.assign(document.createElement('textarea'), { value: text })
  document.body.append(field)
  field.select()
  document.execCommand('copy')
  field.remove()
}
