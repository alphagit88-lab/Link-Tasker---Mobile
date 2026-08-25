export const ENDPOINTS = {
    AUTH: {
        LOGIN: '/User/login',
        FORGOT_PASSWORD: '/User/forgot-password',
        REGISTER: '/User/register',
    },
    USER: {
        USER_TYPES: '/User/user-types',
    },
    USER_PROFILE: {
        PROFILE: '/UserProfile/profile',
        BASIC_PROFILE: '/UserProfile/basic-profile',
        CREATE_TASKER_PROFILE: '/UserProfile/create-tasker-profile',
        CREATE: '/UserProfile/create',
        GET_ALL: '/UserProfile/profiles',
    },
    TASK: {
        EXPERIENCE_LEVELS: '/Task/experience-levels',
        BY_CATEGORY: '/Task/by-category',
        BY_JOBTYPE: '/Task/by-jobtype',
        TASK_TYPES: '/Task/task-types',
        PRICING_OPTIONS: '/Task/pricing-options',
        CREATE: '/Task',
        BID: '/Task/bid',
        GET_TASKERS: '/Task/get-taskers',
        BIDS: '/Task/bids',
        ACCEPT_BID: '/Task/accept-bid',
        REJECT_BID: '/Task/reject-bid',
        DELETE_JOB: '/Task/jobs',
        DOWNLOAD_RECEIPT: '/Task/download-receipt',
        EARNINGS: '/Task/earnings',
    },
    DASHBOARD: {
        STATS: '/Dashboard/stats',
        POPULAR_CATEGORIES: '/Dashboard/popular-categories',
        CATEGORIES: '/Dashboard/categories',
        RECENT_JOBS: '/Dashboard/recent-jobs',
        TASKS: '/Dashboard/tasks',
    },
    BROWSE_JOBS: {
        BROWSE: '/BrowseJobs/browse',
        MY_JOBS: '/BrowseJobs/my-jobs',
    },
    INVITATION: {
        MY_ACTIVE_TASKS: '/Invitation/my-active-tasks',
        SEND_TASK_INVITATIONS: '/Invitation/send-task-invitations',
    },
};
