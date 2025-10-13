import Link from "next/link";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";

// app/page.tsx

export default function Page() {
    return (
        <main className="min-h-screen flex items-center justify-center p-8 bg-background">
            <Card className="w-full max-w-md mx-auto shadow-lg">
                <CardContent className="flex flex-col items-center text-center gap-6 p-8">
                    <div>
                        <h1 className="text-3xl font-bold mb-2">Parking Manager</h1>
                        <p className="mb-6 text-muted-foreground">Select your area to continue</p>
                    </div>
                    <Link href="/attendant/login" passHref legacyBehavior>
                        <Button className="w-full text-base font-semibold">Attendant Login</Button>
                    </Link>
                </CardContent>
            </Card>
        </main>
    );
}