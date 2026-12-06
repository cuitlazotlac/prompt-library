import { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { collection, addDoc, deleteDoc, doc, getDoc, getDocs, query, orderBy, updateDoc } from 'firebase/firestore';
import { useQuery } from '@tanstack/react-query';
import { db } from '@/lib/firebase';
import { useAuth } from '@/contexts/AuthContext';
import { Prompt } from '@/types';
import toast from 'react-hot-toast';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';
import { ModelIcon } from '@/components/ModelIcon';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import '@/styles/model-colors.css';
import { AdUnit } from '@/components/AdUnit';
import { ImageUpload } from '@/components/ImageUpload';
import { isFeatureEnabled } from '@/lib/posthog';
import { ThemeTagsField } from '@/components/ThemeTagsField';
import { VisualPreviewUpload } from '@/components/VisualPreviewUpload';
import { deletePromptPreviewFiles } from '@/lib/visualPreviews';
import { PromptVisualPreview } from '@/types';

const categories = ['Writing', 'Coding', 'Analysis', 'Creative', 'Business', 'Image Generation', 'Other'];
const modelTypes = [
  'All AI Models',
  'ChatGPT',
  'Claude',
  'Gemini',
  'Mistral',
  'Grok',
  'LLaMA',
  'Midjourney'
];

interface CreatePromptFormData {
  title: string;
  description: string;
  content: string;
  category: string;
  modelType: string[];
  tags: string[];
  theme: string;
  projectId: string;
  isPublic: boolean;
  images: { url: string; name: string }[];
  isAnonymous: boolean;
}

export function CreatePrompt() {
  const navigate = useNavigate();
  const { user } = useAuth();
  const { data: projects = [] } = useQuery({ queryKey: ['projects', user?.uid], enabled: !!user && !!db, queryFn: async () => { const snapshot = await getDocs(query(collection(db!, 'users', user!.uid, 'projects'), orderBy('updatedAt', 'desc'))); return snapshot.docs.map((item) => ({ id: item.id, name: String(item.data().name ?? 'Project') })); } });
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [draftPromptId, setDraftPromptId] = useState<string>();
  const draftPromptIdRef = useRef<string>();
  const draftPromiseRef = useRef<Promise<string> | null>(null);
  const submittedRef = useRef(false);
  const [visualPreviews, setVisualPreviews] = useState<PromptVisualPreview[]>([]);
  const [formData, setFormData] = useState<CreatePromptFormData>({
    title: '',
    description: '',
    content: '',
    category: '',
    modelType: [],
    tags: [],
    theme: '',
    projectId: '',
    isPublic: true,
    images: [],
    isAnonymous: false,
  });

  const ensureDraftPromptId = async () => {
    if (!user) throw new Error('Sign in before uploading a visual preview.');
    if (!db) throw new Error('Prompt storage is not configured.');
    if (draftPromptIdRef.current) return draftPromptIdRef.current;
    if (!draftPromiseRef.current) {
      draftPromiseRef.current = addDoc(collection(db, 'prompts'), {
        title: 'Untitled prompt draft',
        content: '',
        description: '',
        category: '',
        modelType: [],
        tags: [],
        authorId: user.uid,
        creatorId: user.uid,
        authorName: user.displayName || 'Community member',
        isPublic: false,
        isDraft: true,
        visualPreviews: [],
        createdAt: new Date(),
        updatedAt: new Date(),
      }).then((draft) => {
        draftPromptIdRef.current = draft.id;
        setDraftPromptId(draft.id);
        return draft.id;
      }).catch((error) => {
        draftPromiseRef.current = null;
        throw error;
      });
    }
    return draftPromiseRef.current;
  };

  useEffect(() => () => {
    const id = draftPromptIdRef.current;
    if (!id || submittedRef.current || !db) return;
    void (async () => {
      try {
        const draft = await getDoc(doc(db!, 'prompts', id));
        const storedMedia = draft.data()?.visualPreviews;
        const media = (Array.isArray(storedMedia) ? storedMedia : []) as PromptVisualPreview[];
        await Promise.all(media.map((item) => deletePromptPreviewFiles([item]).catch(() => undefined)));
        await deleteDoc(doc(db!, 'prompts', id));
      } catch (error) {
        console.error('Could not clean up an unfinished prompt draft:', error);
      }
    })();
  }, []);

  if (!user) {
    navigate('/');
    return null;
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;

    try {
      setIsSubmitting(true);

      const promptData = {
        title: formData.title,
        description: formData.description,
        content: formData.content,
        category: formData.category,
        modelType: formData.modelType,
        tags: formData.tags,
        theme: formData.theme,
        projectId: formData.projectId || null,
        isPublic: formData.isPublic,
        authorId: user.uid,
        creatorId: user.uid,
        authorName: formData.isAnonymous ? 'Anonymous' : (user.displayName || 'Anonymous'),
        createdAt: new Date(),
        updatedAt: new Date(),
        upvotes: 0,
        images: formData.images,
        visualPreviews,
      };

      const docRef = draftPromptId ? { id: draftPromptId } : await addDoc(collection(db, 'prompts'), promptData);
      if (draftPromptId) await updateDoc(doc(db, 'prompts', draftPromptId), { ...promptData, isDraft: false });
      submittedRef.current = true;
      toast.success('Prompt created successfully!');
      navigate(`/prompt/${docRef.id}`);
    } catch (error) {
      console.error('Error creating prompt:', error);
      toast.error('Failed to create prompt');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="container py-8 max-w-2xl">
      <h1 className="mb-8 text-3xl font-bold">Create New Prompt</h1>

      {/* Ad Banner */}
      {/* <div className="mb-8">
        <AdUnit type="banner" />
      </div> */}

      <form onSubmit={handleSubmit} className="space-y-6">
        <div className="space-y-2">
          <div className="flex justify-between items-baseline">
            <Label htmlFor="title">Title</Label>
            <span className="text-sm text-muted-foreground">(Required)</span>
          </div>
          <Input
            id="title"
            value={formData.title}
            onChange={(e) => setFormData({ ...formData, title: e.target.value })}
            required
          />
        </div>

        <div className="space-y-2">
          <div className="flex justify-between items-baseline">
            <Label htmlFor="description">Description</Label>
            <span className="text-sm text-muted-foreground">(Required)</span>
          </div>
          <Textarea
            id="description"
            value={formData.description}
            onChange={(e) => setFormData({ ...formData, description: e.target.value })}
            required
          />
        </div>

        <div className="space-y-2">
          <div className="flex justify-between items-baseline">
            <Label htmlFor="content">Prompt Content</Label>
            <span className="text-sm text-muted-foreground">(Required)</span>
          </div>
          <Textarea
            id="content"
            value={formData.content}
            onChange={(e) => setFormData({ ...formData, content: e.target.value })}
            required
            className="min-h-[200px] font-mono"
          />
        </div>

        <div className="space-y-2">
          <div className="flex justify-between items-baseline">
            <Label htmlFor="category">Category</Label>
            <span className="text-sm text-muted-foreground">(Required)</span>
          </div>
          <Select
            value={formData.category}
            onValueChange={(value) => setFormData({ ...formData, category: value })}
          >
            <SelectTrigger>
              <SelectValue placeholder="Select a category" />
            </SelectTrigger>
            <SelectContent>
              {categories.map((category) => (
                <SelectItem key={category} value={category}>
                  {category}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        <div className="space-y-2">
          <div className="flex justify-between items-baseline">
            <Label>Preferred AI Models</Label>
            <span className="text-sm text-muted-foreground">(Optional)</span>
          </div>
          <div className="flex flex-wrap gap-2">
            {modelTypes.map((model) => {
              const modelKey = model.toLowerCase().replace(/\s+/g, '-');
              return (
                <Button
                  key={model}
                  type="button"
                  variant="outline"
                  onClick={() => {
                    const newModelType = formData.modelType.includes(model)
                      ? formData.modelType.filter((m) => m !== model)
                      : [...formData.modelType, model];
                    setFormData({ ...formData, modelType: newModelType });
                  }}
                  className={`gap-2 ${
                    model === 'All AI Models' ? 'model-button-all-ai-models' : `model-button model-button-${modelKey}`
                  }`}
                  data-state={formData.modelType.includes(model) ? 'active' : undefined}
                >
                  <ModelIcon model={model} className={model === 'All AI Models' ? 'icon' : ''} />
                  <span>{model}</span>
                </Button>
              );
            })}
          </div>
        </div>

        <ThemeTagsField theme={formData.theme} tags={formData.tags} onThemeChange={(theme) => setFormData({ ...formData, theme, category: theme })} onTagsChange={(tags) => setFormData({ ...formData, tags })} />
        <div className="space-y-2"><Label htmlFor="project">Project</Label><select id="project" value={formData.projectId} onChange={(event) => setFormData({ ...formData, projectId: event.target.value })} className="flex h-10 w-full rounded-md border border-input bg-background px-3 text-sm"><option value="">Uncategorized</option>{projects.map((project) => <option key={project.id} value={project.id}>{project.name}</option>)}</select></div>
        <div className="space-y-2"><Label htmlFor="visibility">Visibility</Label><select id="visibility" value={formData.isPublic ? "public" : "private"} onChange={(event) => setFormData({ ...formData, isPublic: event.target.value === "public" })} className="flex h-10 w-full rounded-md border border-input bg-background px-3 text-sm"><option value="private">Private — only you</option><option value="public">Public — share with Community</option></select></div>

        {isFeatureEnabled('enable-image-upload') && (
          <div className="space-y-2">
            <Label>Images (Optional)</Label>
            <ImageUpload
              images={formData.images}
              onChange={(images) => setFormData({ ...formData, images })}
            />
          </div>
        )}

        <VisualPreviewUpload previews={visualPreviews} onChange={setVisualPreviews} promptId={draftPromptId} onEnsurePromptId={ensureDraftPromptId} />

        <div className="flex items-center space-x-2">
          <input
            type="checkbox"
            id="anonymous"
            checked={formData.isAnonymous}
            onChange={(e) => setFormData({ ...formData, isAnonymous: e.target.checked })}
            className="h-4 w-4 rounded border-gray-300 text-primary focus:ring-primary"
          />
          <Label htmlFor="anonymous">Post anonymously</Label>
        </div>

        <Button type="submit" disabled={isSubmitting}>
          {isSubmitting ? 'Creating...' : 'Create Prompt'}
        </Button>
      </form>
    </div>
  );
}
