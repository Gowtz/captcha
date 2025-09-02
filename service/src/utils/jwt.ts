import jwt from 'jsonwebtoken';
import { TokenPayload } from '../types';

const JWT_SECRET = process.env.JWT_SECRET || 'your-super-secret-jwt-key-change-in-production';
const TOKEN_EXPIRY = 5 * 60; // 5 minutes

export class JWTUtils {
  static generateToken(payload: Omit<TokenPayload, 'exp'>): string {
    const tokenPayload: TokenPayload = {
      ...payload,
      exp: Math.floor(Date.now() / 1000) + TOKEN_EXPIRY
    };

    return jwt.sign(tokenPayload, JWT_SECRET, { algorithm: 'HS256' });
  }

  static verifyToken(token: string): TokenPayload | null {
    try {
      const decoded = jwt.verify(token, JWT_SECRET) as TokenPayload;
      
      // Check if token is expired
      if (decoded.exp < Math.floor(Date.now() / 1000)) {
        return null;
      }

      return decoded;
    } catch (error) {
      return null;
    }
  }

  static isTokenExpired(token: string): boolean {
    try {
      const decoded = jwt.decode(token) as TokenPayload;
      if (!decoded || !decoded.exp) return true;
      
      return decoded.exp < Math.floor(Date.now() / 1000);
    } catch {
      return true;
    }
  }
}
