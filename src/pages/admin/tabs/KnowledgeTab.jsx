import React, { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { adminAction } from '@/functions/adminAction';
import { exportKnowledgePack } from '@/functions/exportKnowledgePack';
import { BookOpen, Download, Plus, Trash2, Save, CheckCircle, XCircle, Loader2 } from 'lucide-react';

export default function KnowledgeTab({ configs, adminToken, onRefresh }) {
    const sourcesConfig = configs.find(c => c.key === 'knowledge_sources');
    const initialSources = (() => {
        try { return JSON.parse(sourcesConfig?.value || '[]'); } catch { return []; }
    })();

    const [sources, setSources] = useState(initialSources.length ? initialSources : [
        'https://hushtv.com',
        'https://hushtv.com/Pricing',
        'https://hushtv.com/Resellers',
        'https://hushtv.com/FAQ',
        'https://hushtv.com/CustomerLogin',
    ]);
    const [saving, setSaving] = useState(false);
    const [downloading, setDownloading] = useState(false);
    const [results, setResults] = useState(null);
    const [error, setError] = useState('');

    const cleanSources = sources.map(s => s.trim()).filter(Boolean);

    const updateSource = (i, val) => {
        const copy = [...sources];
        copy[i] = val;
        setSources(copy);
    };
    const addSource = () => setSources([...sources, '']);
    const removeSource = (i) => setSources(sources.filter((_, idx) => idx !== i));

    const saveSources = async () => {
        setSaving(true);
        await adminAction({
            admin_token: adminToken,
            action: 'set_config',
            payload: { key: 'knowledge_sources', value: JSON.stringify(cleanSources), label: 'Knowledge Pack Source Pages' }
        });
        setSaving(false);
        onRefresh();
    };

    const download = async () => {
        setDownloading(true);
        setError('');
        setResults(null);
        try {
            await saveSources();
            const res = await exportKnowledgePack({ admin_token: adminToken, sources: cleanSources });
            const { filename, markdown, sources: sourceResults } = res.data;
            const blob = new Blob([markdown], { type: 'text/markdown;charset=utf-8' });
            const url = URL.createObjectURL(blob);
            const link = document.createElement('a');
            link.href = url;
            link.download = filename;
            document.body.appendChild(link);
            link.click();
            document.body.removeChild(link);
            URL.revokeObjectURL(url);
            setResults(sourceResults);
        } catch (e) {
            setError(e?.response?.data?.error || e.message || 'Download failed');
        }
        setDownloading(false);
    };

    return (
        <div className="space-y-6">
            <Card className="bg-slate-800/50 border-blue-500/30">
                <CardHeader className="pb-3">
                    <CardTitle className="text-white flex items-center gap-2">
                        <BookOpen className="w-5 h-5 text-cyan-400" />
                        AI Knowledge Pack
                    </CardTitle>
                    <p className="text-sm text-gray-400">
                        Downloads one Markdown file with the HushTV product knowledge (sign-in steps, features, troubleshooting)
                        plus the text of the website pages listed below. Upload that file to your Telegram bot so it can learn HushTV.
                    </p>
                </CardHeader>
                <CardContent className="space-y-3">
                    <p className="text-xs text-gray-500 uppercase tracking-wider">Website pages to include</p>
                    <div className="space-y-2">
                        {sources.map((source, i) => (
                            <div key={i} className="flex gap-2 items-center">
                                <Input
                                    value={source}
                                    onChange={(e) => updateSource(i, e.target.value)}
                                    placeholder="https://hushtv.com/guides"
                                    className="bg-slate-900 border-blue-500/30 text-white flex-1"
                                />
                                <Button variant="ghost" size="icon" onClick={() => removeSource(i)} className="text-red-400 hover:text-red-300 hover:bg-red-500/10">
                                    <Trash2 className="w-4 h-4" />
                                </Button>
                            </div>
                        ))}
                    </div>
                    <p className="text-xs text-gray-500">
                        Add each page you want the bot to learn: shop and checkout, guides, reseller information, FAQ, terms.
                        Pages must be publicly reachable; they are fetched live when you download, so the pack stays current.
                    </p>
                    <div className="flex flex-wrap gap-3 pt-2">
                        <Button variant="outline" onClick={addSource} className="border-blue-500/30 text-cyan-300 hover:bg-blue-500/10">
                            <Plus className="w-4 h-4 mr-2" /> Add Page
                        </Button>
                        <Button variant="outline" onClick={saveSources} disabled={saving} className="border-blue-500/30 text-cyan-300 hover:bg-blue-500/10">
                            <Save className="w-4 h-4 mr-2" /> {saving ? 'Saving...' : 'Save List'}
                        </Button>
                        <Button onClick={download} disabled={downloading} className="bg-blue-600 hover:bg-blue-700">
                            {downloading ? <Loader2 className="w-4 h-4 mr-2 animate-spin" /> : <Download className="w-4 h-4 mr-2" />}
                            {downloading ? 'Building pack...' : 'Download Knowledge Pack'}
                        </Button>
                    </div>
                    {error && <p className="text-sm text-red-400">⚠ {error}</p>}
                </CardContent>
            </Card>

            {results && (
                <Card className="bg-slate-800/50 border-blue-500/30">
                    <CardHeader className="pb-3">
                        <CardTitle className="text-white text-base">Last download</CardTitle>
                        <p className="text-sm text-gray-400">
                            {results.length === 0
                                ? 'Pack built with the built-in HushTV knowledge only (no website pages listed).'
                                : 'Pack built with the built-in HushTV knowledge and the pages below.'}
                        </p>
                    </CardHeader>
                    <CardContent className="space-y-2">
                        {results.map((r) => (
                            <div key={r.url} className="flex items-start gap-2 text-sm">
                                {r.ok
                                    ? <CheckCircle className="w-4 h-4 text-green-400 mt-0.5 flex-shrink-0" />
                                    : <XCircle className="w-4 h-4 text-red-400 mt-0.5 flex-shrink-0" />}
                                <div className="min-w-0">
                                    <p className="text-gray-300 break-all">{r.url}</p>
                                    <p className="text-xs text-gray-500">
                                        {r.ok ? `${r.chars.toLocaleString()} characters copied` : `Could not load: ${r.error}`}
                                    </p>
                                </div>
                            </div>
                        ))}
                    </CardContent>
                </Card>
            )}
        </div>
    );
}