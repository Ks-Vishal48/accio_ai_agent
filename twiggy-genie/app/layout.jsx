import './globals.css'

export const metadata = {
    title: 'Genie by Twiggy',
    description: 'AI food ordering assistant',
}

export default function RootLayout({ children }) {
    return (
        <html lang="en">
            <body>{children}</body>
        </html>
    )
}
