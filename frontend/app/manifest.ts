import type { MetadataRoute } from 'next'

// FORCE la route manifest en mode statique
export const dynamic = 'force-static'

export default function manifest(): MetadataRoute.Manifest {
    return {
        short_name: 'My App',
        name: 'My Progressive Web App',
        description: 'A sample progressive web app.',
        start_url: '/index.html',
        display: 'standalone',
        theme_color: '#3f51b5',
        background_color: '#ffffff',
        orientation: 'any',
        icons: [
            { src: 'icon64.ico', sizes: '64x64', type: 'image/x-icon' },
            { src: 'favicon-32x32.png', sizes: '32x32', type: 'image/png' },
            { src: 'favicon-16x16.png', sizes: '16x16', type: 'image/png' },
            { src: 'logo192.png', sizes: '192x192', type: 'image/png' },
            { src: 'logo512.png', sizes: '512x512', type: 'image/png' },
        ],
        screenshots: [
            {
                src: 'screenshots/screenshot1.png',
                sizes: '1280x720',
                type: 'image/png',
            },
            {
                src: 'screenshots/screenshot2.png',
                sizes: '720x1280',
                type: 'image/png',
                form_factor: 'narrow' as 'narrow',
            },
        ],
        share_target: {
            action: '/share-handler',
            method: 'POST',
            enctype: 'multipart/form-data',
            params: {
                files: [
                    // Enhanced file acceptance for WhatsApp exports
                    {
                        name: 'textFiles',
                        accept: [
                            'text/plain',
                            'text/*',
                            '.txt',
                            '.text',
                            // WhatsApp exports might not have proper MIME types
                            'application/octet-stream'
                        ]
                    },
                    {
                        name: 'zipFiles',
                        accept: [
                            'application/zip',
                            'application/x-zip-compressed',
                            '.zip'
                        ]
                    },
                    // Additional catch-all for files without proper MIME types
                    {
                        name: 'anyFiles',
                        accept: ['*/*']
                    }
                ],
            },
        },
        prefer_related_applications: false,
        related_applications: [],
        categories: ['productivity', 'utilities'],
    }
}