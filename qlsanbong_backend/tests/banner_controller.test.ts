import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { Response } from 'express';
import type { AuthRequest } from '../src/types';

const mockState = vi.hoisted(() => ({
    procedureCalls: [] as Array<{ procedure: string; parameters: Record<string, unknown> }>
}));

vi.mock('../src/config/db', () => ({
    sql: {
        Int: 'Int',
        Bit: 'Bit',
        MAX: 'MAX',
        NVarChar: () => 'NVarChar',
        VarChar: () => 'VarChar'
    },
    poolPromise: Promise.resolve({
        request() {
            const parameters: Record<string, unknown> = {};
            return {
                input(name: string, _type: unknown, value: unknown) {
                    parameters[name] = value;
                    return this;
                },
                async execute(procedure: string) {
                    mockState.procedureCalls.push({ procedure, parameters });
                    return procedure === 'sp_LayChiTietBanner'
                        ? { recordset: [{ id: 7, hinh_anh: 'https://res.cloudinary.com/test/banner.jpg', video_url: null }] }
                        : { recordset: [] };
                }
            };
        }
    })
}));

vi.mock('../src/services/uploadService', () => ({
    ensureCloudinaryUrl: vi.fn(async (url: string) => url),
    deleteFromCloudinary: vi.fn(async () => undefined)
}));

vi.mock('../src/services/emailService', () => ({
    sendContactEmailToAdmin: vi.fn(),
    sendContactReplyEmail: vi.fn()
}));

vi.mock('../src/services/cacheService', () => ({
    default: {
        get: vi.fn(),
        set: vi.fn(),
        delPrefix: vi.fn()
    }
}));

import { suaBanner } from '../src/controllers/contentController';

describe('Cập nhật link điều hướng banner', () => {
    beforeEach(() => {
        mockState.procedureCalls = [];
    });

    it.each([
        { submittedLink: '/dat-san-moi', expectedLink: '/dat-san-moi' },
        { submittedLink: '', expectedLink: null }
    ])('ưu tiên link điều hướng mới ($submittedLink) thay vì link cũ', async ({ submittedLink, expectedLink }) => {
        const response = {
            status: vi.fn().mockReturnThis(),
            json: vi.fn().mockReturnThis()
        };

        await suaBanner({
            params: { id: '7' },
            body: {
                id: 7,
                tieu_de: 'Banner test',
                loai_banner: 'IMAGE',
                hinh_anh: 'https://res.cloudinary.com/test/banner.jpg',
                lien_ket: 'https://example.com/link-cu',
                link_dieu_huong: submittedLink,
                thu_tu: 1,
                trang_thai: 1
            }
        } as unknown as AuthRequest, response as unknown as Response);

        const updateCall = mockState.procedureCalls.find((call) => call.procedure === 'sp_SuaBanner');
        expect(updateCall?.parameters.lien_ket).toBe(expectedLink);
        expect(response.status).toHaveBeenCalledWith(200);
    });
});
