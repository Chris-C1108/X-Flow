import { FetchParams } from '../ApiClient';

export interface VideoVariant {
    url: string;
    quality?: 'hd' | 'sd' | 'low';
    bitrate?: number;
    width?: number;
    height?: number;
}

export interface AdapterComment {
    time: string;
    content: string;
}

export interface AdapterCapabilities {
    comments?: boolean;
    authorVideos?: boolean;
    similarVideos?: boolean;
    animeChannel?: boolean;
}

export interface UnifiedVideoItem {
    id: string;                  // Unique post/video identifier
    url_cd: string;              // Code for detail fetching/comments
    thumbnail: string;           // Cover/preview image URL
    title: string;               // Video description or tweet text
    tweet_account: string;       // Twitter username (without @)
    authorDisplayName?: string;  // Author's display name
    authorAvatar?: string;       // Author avatar URL
    authorId?: string;           // Numeric/site author ID
    favorite: number;            // Likes or bookmark count
    pv: number;                  // Views/plays count
    duration: number;            // Duration in seconds
    url: string;                 // Final MP4 stream URL (if available immediately)
    previewUrl?: string;         // Low-bitrate MP4 stream for hover preview
    variants?: VideoVariant[];   // Multi-quality stream candidates
    extraVideos?: Array<{ url: string; thumbnail?: string }>;
    tags?: string[];             // Normalized tags/categories
    commentCount?: number;       // Native site comment count
    publishedAt?: string;        // Post or ingestion timestamp
    aspectRatio?: number;        // Width / height ratio
    siteKey?: string;            // Canonical site key from SiteRegistry
    isDetailsLoaded: boolean;    // Whether final video URL and details are fetched
    originalUrl?: string;        // External post link (e.g. x.com status link)
}

export interface FetchListResult {
    posts: UnifiedVideoItem[];
    nextCursor: string;
    hasMore: boolean;
}

export interface FilterOption {
    id: string;
    label: string;
    en?: string;
    icon?: string;
}

export interface FilterGroup {
    id: string; // e.g. "range" | "sort" | "category" | "duration" | "tag"
    title: string;
    type: 'range' | 'sort' | 'category' | 'duration' | 'tag';
    options: FilterOption[];
}

export interface SiteAdapter {
    id: string;
    name: string;
    readonly capabilities?: AdapterCapabilities;
    matches(hostname: string): boolean;
    getSiteKey?(hostname?: string): string;

    // Core Fetch API
    fetchList(params: FetchParams, isAnime: boolean): Promise<FetchListResult>;

    // UI Capabilities Configuration
    getFilterGroups?(isAnime: boolean): FilterGroup[];

    // Video Resolution & Lazy Details
    fetchDetailHtml?(postId: string): Promise<string>;
    parseDetailHtml?(html: string): {
        title?: string;
        tweetAccount?: string;
        videoPath?: string;
        originalUrl?: string;
        duration?: number;
        tags?: string[];
        authorAvatar?: string;
    };
    resolveVideoUrl?(videoPath: string): Promise<string>;

    // User Profile, Related Videos & Comments
    fetchAuthorVideos?(username: string, cursor?: string, authorId?: string): Promise<FetchListResult>;
    fetchSimilarVideos?(item: UnifiedVideoItem): Promise<UnifiedVideoItem[]>;
    fetchComments?(item: UnifiedVideoItem): Promise<AdapterComment[]>;
    postComment?(item: UnifiedVideoItem, message: string): Promise<boolean>;
}
