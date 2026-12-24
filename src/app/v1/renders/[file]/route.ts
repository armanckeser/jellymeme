import { GET as serveExport } from '@/app/api/render/[id]/file/route'

export const runtime = 'nodejs'

/**
 * GET /v1/renders/{id}.{format}: a finished export, for a link pasted into a chat. Under /v1/ because that
 * opens without the password: chat apps and friends can't sign in. The random id is what keeps the file private.
 */
export async function GET(request: Request, { params }: { params: Promise<{ file: string }> }) {
  const { file } = await params
  return serveExport(request, { params: Promise.resolve({ id: file.split('.')[0] }) })
}
