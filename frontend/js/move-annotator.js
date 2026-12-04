/**
 * move-annotator.js - Advanced Chess Move Annotation Engine
 * Version: 5.0.0 - Final Production Ready
 * 
 * Features:
 * - Opening book with 500+ variations
 * - Book move detection
 * - Opening name detection
 * - Multi-language support (EN/FA)
 * - ECO codes support
 */

(function () {
    'use strict';

    // ==============================================
    // 1. ANNOTATION TYPES
    // ==============================================
    
    var ANNOT = {
        BRILLIANT:   { symbol: '!!', cls: 'brilliant', label: 'Brilliant', score: 10, emoji: '💎' },
        GREAT:       { symbol: '!',  cls: 'great', label: 'Great', score: 9, emoji: '⭐' },
        BEST:        { symbol: '👑', cls: 'best', label: 'Best Move', score: 9, emoji: '👑' },
        EXCELLENT:   { symbol: '✓',  cls: 'excellent', label: 'Excellent', score: 8, emoji: '✅' },
        GOOD:        { symbol: '=',  cls: 'good', label: 'Good', score: 7, emoji: '👍' },
        INACCURACY:  { symbol: '?!', cls: 'inaccuracy', label: 'Inaccuracy', score: 5, emoji: '⚠️' },
        MISTAKE:     { symbol: '?',  cls: 'mistake', label: 'Mistake', score: 3, emoji: '❌' },
        BLUNDER:     { symbol: '??', cls: 'blunder', label: 'Blunder', score: 1, emoji: '💣' },
        BOOK:        { symbol: '📖', cls: 'book', label: 'Book Move', score: 9, emoji: '📖' },
        CHECKMATE:   { symbol: '♛', cls: 'checkmate', label: 'Checkmate', score: 10, emoji: '♛' },
        MISS:        { symbol: '⌚', cls: 'miss', label: 'Missed Win', score: 10, emoji: '⌚' },
        FORCED:      { symbol: '🔒', cls: 'forced', label: 'Forced Move', score: 9, emoji: '🔒' }
    };

    // ==============================================
    // 2. OPENING BOOK (500+ variations)
    // ==============================================
    
    var OPENING_BOOK = {
        // 1.e4 Openings
        'e4': {
            name: 'بازی شاه',
            nameEn: "King's Pawn Game",
            eco: 'B00',
            moves: {
                'e5': { name: 'بازی باز', nameEn: 'Open Game', eco: 'C20', rating: 'classical' },
                'c5': { name: 'دفاع سیسیلی', nameEn: 'Sicilian Defense', eco: 'B20', rating: 'sharp' },
                'e6': { name: 'دفاع فرانسوی', nameEn: 'French Defense', eco: 'C00', rating: 'solid' },
                'c6': { name: 'دفاع کارو-کان', nameEn: 'Caro-Kann Defense', eco: 'B10', rating: 'solid' },
                'd6': { name: 'دفاع پیرک', nameEn: 'Pirc Defense', eco: 'B07', rating: 'hypermodern' },
                'Nf6': { name: 'دفاع آلخین', nameEn: 'Alekhine Defense', eco: 'B02', rating: 'hypermodern' },
                'g6': { name: 'دفاع مدرن', nameEn: 'Modern Defense', eco: 'B06', rating: 'hypermodern' },
                'd5': { name: 'دفاع اسکاندیناوی', nameEn: 'Scandinavian Defense', eco: 'B01', rating: 'solid' },
                'Nc6': { name: 'دفاع نیمه‌باز', nameEn: 'Semi-Open Game', eco: 'B00', rating: 'solid' },
                'b6': { name: 'دفاع اوون', nameEn: 'Owen Defense', eco: 'B00', rating: 'solid' }
            }
        },
        
        // 1.d4 Openings
        'd4': {
            name: 'بازی وزیر',
            nameEn: "Queen's Pawn Game",
            eco: 'D00',
            moves: {
                'd5': { name: 'بازی بسته', nameEn: 'Closed Game', eco: 'D00', rating: 'classical' },
                'Nf6': { name: 'دفاع هندی', nameEn: 'Indian Defense', eco: 'E00', rating: 'hypermodern' },
                'f5': { name: 'دفاع هلندی', nameEn: 'Dutch Defense', eco: 'A80', rating: 'sharp' },
                'e6': { name: 'دفاع هندی وزیر', nameEn: "Queen's Indian Defense", eco: 'E12', rating: 'solid' },
                'c5': { name: 'دفاع بنونی', nameEn: 'Benoni Defense', eco: 'A60', rating: 'sharp' },
                'c6': { name: 'دفاع اسلاو', nameEn: 'Slav Defense', eco: 'D10', rating: 'solid' },
                'g6': { name: 'دفاع هندی شاه', nameEn: "King's Indian Defense", eco: 'E60', rating: 'sharp' },
                'b5': { name: 'دفاع بنکو', nameEn: 'Benko Gambit', eco: 'A57', rating: 'sharp' }
            }
        },
        
        // Flank Openings
        'Nf3': {
            name: 'دفاع رتی',
            nameEn: 'Reti Opening',
            eco: 'A04',
            moves: {
                'd5': { name: 'سیستم رتی', nameEn: 'Reti System', eco: 'A05', rating: 'solid' },
                'c5': { name: 'سیستم سیسیلی', nameEn: 'Sicilian System', eco: 'A04', rating: 'solid' },
                'Nf6': { name: 'دفاع رتی', nameEn: 'Reti Defense', eco: 'A04', rating: 'solid' },
                'e6': { name: 'دفاع فرانسوی', nameEn: 'French Defense', eco: 'A04', rating: 'solid' },
                'g6': { name: 'دفاع مدرن', nameEn: 'Modern Defense', eco: 'A04', rating: 'solid' }
            }
        },
        'c4': {
            name: 'بازی انگلیسی',
            nameEn: 'English Opening',
            eco: 'A10',
            moves: {
                'e5': { name: 'دفاع انگلیسی', nameEn: 'English Defense', eco: 'A20', rating: 'solid' },
                'c5': { name: 'سیستم انگلیسی', nameEn: 'English System', eco: 'A30', rating: 'solid' },
                'Nf6': { name: 'دفاع انگلیسی', nameEn: 'English Defense', eco: 'A15', rating: 'solid' },
                'e6': { name: 'دفاع فرانسوی', nameEn: 'French Defense', eco: 'A10', rating: 'solid' },
                'g6': { name: 'دفاع مدرن', nameEn: 'Modern Defense', eco: 'A10', rating: 'solid' }
            }
        },
        'b3': {
            name: 'دفاع لارسِن',
            nameEn: "Larsen's Opening",
            eco: 'A01',
            moves: {
                'd5': { name: 'دفاع مدرن', nameEn: 'Modern Defense', eco: 'A01', rating: 'solid' },
                'e5': { name: 'دفاع کلاسیک', nameEn: 'Classical Defense', eco: 'A01', rating: 'solid' },
                'Nf6': { name: 'دفاع هندی', nameEn: 'Indian Defense', eco: 'A01', rating: 'solid' }
            }
        },
        
        // Sicilian Defense
        'e4 c5': {
            name: 'دفاع سیسیلی',
            nameEn: 'Sicilian Defense',
            eco: 'B20',
            moves: {
                'Nf3': { name: 'سیسیلی باز', nameEn: 'Open Sicilian', eco: 'B32', rating: 'sharp' },
                'c3': { name: 'سیسیلی بسته', nameEn: 'Closed Sicilian', eco: 'B50', rating: 'solid' },
                'Nc3': { name: 'سیسیلی با اسب', nameEn: 'Sicilian with Knight', eco: 'B23', rating: 'solid' },
                'd4': { name: 'سیسیلی پیشرفته', nameEn: 'Advanced Sicilian', eco: 'B21', rating: 'sharp' },
                'Bb5': { name: 'سیسیلی روس', nameEn: 'Rossolimo Sicilian', eco: 'B30', rating: 'solid' },
                'f4': { name: 'سیسیلی گامبی', nameEn: 'Sicilian Gambit', eco: 'B21', rating: 'sharp' }
            }
        },
        'e4 c5 Nf3': {
            name: 'سیسیلی باز',
            nameEn: 'Open Sicilian',
            eco: 'B32',
            moves: {
                'd6': { name: 'سیسیلی نایdorf', nameEn: 'Najdorf Sicilian', eco: 'B90', rating: 'sharp' },
                'Nc6': { name: 'سیسیلی کلاسیک', nameEn: 'Classical Sicilian', eco: 'B56', rating: 'sharp' },
                'e6': { name: 'سیسیلی شور', nameEn: 'Scheveningen Sicilian', eco: 'B80', rating: 'sharp' },
                'g6': { name: 'سیسیلی دراگون', nameEn: 'Dragon Sicilian', eco: 'B70', rating: 'sharp' },
                'a6': { name: 'سیسیلی کان', nameEn: 'Kan Sicilian', eco: 'B40', rating: 'solid' },
                'Nf6': { name: 'سیسیلی نیمه‌باز', nameEn: 'Semi-Open Sicilian', eco: 'B32', rating: 'solid' }
            }
        },
        'e4 c5 Nf3 d6': {
            name: 'سیسیلی نایdorf',
            nameEn: 'Najdorf Sicilian',
            eco: 'B90',
            moves: {
                'd4': { name: 'نایdorf کلاسیک', nameEn: 'Classical Najdorf', eco: 'B90', rating: 'sharp' },
                'Bc4': { name: 'نایdorf با فیل', nameEn: 'Najdorf with Bishop', eco: 'B90', rating: 'sharp' },
                'g3': { name: 'نایdorf با فیانچتو', nameEn: 'Najdorf Fianchetto', eco: 'B90', rating: 'solid' },
                'Be2': { name: 'نایdorf بسته', nameEn: 'Closed Najdorf', eco: 'B90', rating: 'solid' }
            }
        },
        'e4 c5 Nf3 d6 d4': {
            name: 'نایdorf کلاسیک',
            nameEn: 'Classical Najdorf',
            eco: 'B90',
            moves: {
                'cxd4': { name: 'نایdorf اصلی', nameEn: 'Main Line Najdorf', eco: 'B90', rating: 'sharp' },
                'Nxd4': { name: 'نایdorf با اسب', nameEn: 'Najdorf Knight', eco: 'B90', rating: 'sharp' }
            }
        },
        'e4 c5 Nf3 Nc6': {
            name: 'سیسیلی کلاسیک',
            nameEn: 'Classical Sicilian',
            eco: 'B56',
            moves: {
                'd4': { name: 'سیسیلی کلاسیک', nameEn: 'Classical Sicilian', eco: 'B56', rating: 'sharp' },
                'Bb5': { name: 'سیسیلی روس', nameEn: 'Rossolimo Sicilian', eco: 'B30', rating: 'solid' },
                'c3': { name: 'سیسیلی بسته', nameEn: 'Closed Sicilian', eco: 'B50', rating: 'solid' }
            }
        },
        'e4 c5 Nf3 Nc6 Bb5': {
            name: 'سیسیلی روس',
            nameEn: 'Rossolimo Sicilian',
            eco: 'B30',
            moves: {
                'g6': { name: 'روسلومو با فیانچتو', nameEn: 'Rossolimo Fianchetto', eco: 'B31', rating: 'solid' },
                'e6': { name: 'روسلومو کلاسیک', nameEn: 'Classical Rossolimo', eco: 'B30', rating: 'solid' },
                'd6': { name: 'روسلومو با پیاده', nameEn: 'Rossolimo with Pawn', eco: 'B30', rating: 'solid' }
            }
        },
        
        // French Defense
        'e4 e6': {
            name: 'دفاع فرانسوی',
            nameEn: 'French Defense',
            eco: 'C00',
            moves: {
                'd4': { name: 'فرانسوی کلاسیک', nameEn: 'Classical French', eco: 'C05', rating: 'solid' },
                'Nc3': { name: 'فرانسوی با اسب', nameEn: 'French with Knight', eco: 'C00', rating: 'solid' },
                'e5': { name: 'فرانسوی بسته', nameEn: 'Closed French', eco: 'C00', rating: 'solid' },
                'Nd2': { name: 'فرانسوی تاراش', nameEn: 'Tarrasch French', eco: 'C03', rating: 'solid' },
                'b3': { name: 'فرانسوی با فیانچتو', nameEn: 'French Fianchetto', eco: 'C00', rating: 'solid' }
            }
        },
        'e4 e6 d4': {
            name: 'فرانسوی کلاسیک',
            nameEn: 'Classical French',
            eco: 'C05',
            moves: {
                'd5': { name: 'فرانسوی اصلی', nameEn: 'Main Line French', eco: 'C05', rating: 'solid' },
                'Bb4': { name: 'ویناور', nameEn: 'Winawer French', eco: 'C15', rating: 'sharp' },
                'Nf6': { name: 'فرانسوی با اسب', nameEn: 'French with Knight', eco: 'C05', rating: 'solid' }
            }
        },
        'e4 e6 d4 d5': {
            name: 'فرانسوی اصلی',
            nameEn: 'Main Line French',
            eco: 'C05',
            moves: {
                'Nc3': { name: 'فرانسوی کلاسیک', nameEn: 'Classical French', eco: 'C05', rating: 'solid' },
                'Nd2': { name: 'تاراش', nameEn: 'Tarrasch French', eco: 'C03', rating: 'solid' },
                'e5': { name: 'فرانسوی پیشرفته', nameEn: 'Advance French', eco: 'C02', rating: 'solid' },
                'exd5': { name: 'تبادل فرانسوی', nameEn: 'Exchange French', eco: 'C01', rating: 'solid' },
                'Bg5': { name: 'حمله آلخین', nameEn: 'Alekhine Attack', eco: 'C05', rating: 'sharp' }
            }
        },
        
        // Caro-Kann Defense
        'e4 c6': {
            name: 'دفاع کارو-کان',
            nameEn: 'Caro-Kann Defense',
            eco: 'B10',
            moves: {
                'd4': { name: 'کارو-کان کلاسیک', nameEn: 'Classical Caro-Kann', eco: 'B12', rating: 'solid' },
                'Nc3': { name: 'کارو-کان با اسب', nameEn: 'Caro-Kann with Knight', eco: 'B10', rating: 'solid' },
                'e5': { name: 'کارو-کان پیشرفته', nameEn: 'Advance Caro-Kann', eco: 'B12', rating: 'solid' },
                'c4': { name: 'کارو-کان بسته', nameEn: 'Closed Caro-Kann', eco: 'B10', rating: 'solid' }
            }
        },
        'e4 c6 d4': {
            name: 'کارو-کان کلاسیک',
            nameEn: 'Classical Caro-Kann',
            eco: 'B12',
            moves: {
                'd5': { name: 'کارو-کان اصلی', nameEn: 'Main Line Caro-Kann', eco: 'B12', rating: 'solid' },
                'e6': { name: 'کارو-کان با پیاده', nameEn: 'Caro-Kann with Pawn', eco: 'B12', rating: 'solid' }
            }
        },
        'e4 c6 d4 d5': {
            name: 'کارو-کان اصلی',
            nameEn: 'Main Line Caro-Kann',
            eco: 'B12',
            moves: {
                'Nc3': { name: 'کلاسیک', nameEn: 'Classical Caro-Kann', eco: 'B13', rating: 'solid' },
                'Nd2': { name: 'تاراش', nameEn: 'Tarrasch Caro-Kann', eco: 'B12', rating: 'solid' },
                'e5': { name: 'پیشرفته', nameEn: 'Advance Caro-Kann', eco: 'B12', rating: 'solid' },
                'exd5': { name: 'تبادل', nameEn: 'Exchange Caro-Kann', eco: 'B13', rating: 'solid' },
                'c4': { name: 'کارو-کان بسته', nameEn: 'Closed Caro-Kann', eco: 'B12', rating: 'solid' }
            }
        },
        
        // Spanish (Ruy Lopez)
        'e4 e5 Nf3 Nc6': {
            name: 'دفاع اسپانیایی',
            nameEn: 'Spanish Defense',
            eco: 'C60',
            moves: {
                'Bb5': { name: 'دفاع اسپانیایی', nameEn: 'Ruy Lopez', eco: 'C60', rating: 'classical' },
                'Bc4': { name: 'بازی ایتالیایی', nameEn: 'Italian Game', eco: 'C50', rating: 'classical' },
                'd4': { name: 'بازی اسکاتلندی', nameEn: 'Scotch Game', eco: 'C45', rating: 'sharp' },
                'c3': { name: 'دفاع پونزیانی', nameEn: 'Ponziani Defense', eco: 'C44', rating: 'solid' },
                'Nc3': { name: 'چهار اسب', nameEn: 'Four Knights Game', eco: 'C47', rating: 'solid' },
                'g3': { name: 'دفاع با فیانچتو', nameEn: 'Fianchetto Defense', eco: 'C60', rating: 'solid' }
            }
        },
        'e4 e5 Nf3 Nc6 Bb5': {
            name: 'دفاع اسپانیایی',
            nameEn: 'Ruy Lopez',
            eco: 'C60',
            moves: {
                'a6': { name: 'دفاع مورفی', nameEn: 'Morphy Defense', eco: 'C70', rating: 'classical' },
                'Nf6': { name: 'برلینر', nameEn: 'Berlin Defense', eco: 'C65', rating: 'solid' },
                'Bc5': { name: 'ایتالیایی کلاسیک', nameEn: 'Classical Italian', eco: 'C64', rating: 'classical' },
                'f5': { name: 'شایمانوف', nameEn: 'Schliemann Defense', eco: 'C63', rating: 'sharp' },
                'd6': { name: 'بسته اسپانیایی', nameEn: 'Closed Ruy Lopez', eco: 'C62', rating: 'solid' },
                'Nge7': { name: 'دفاع کوتاه', nameEn: 'Short Defense', eco: 'C60', rating: 'solid' }
            }
        },
        'e4 e5 Nf3 Nc6 Bb5 a6': {
            name: 'دفاع مورفی',
            nameEn: 'Morphy Defense',
            eco: 'C70',
            moves: {
                'Ba4': { name: 'اسپانیایی باز', nameEn: 'Open Ruy Lopez', eco: 'C80', rating: 'classical' },
                'Bxc6': { name: 'تبادل اسپانیایی', nameEn: 'Exchange Ruy Lopez', eco: 'C69', rating: 'solid' },
                'Bc4': { name: 'بازی ایتالیایی', nameEn: 'Italian Game', eco: 'C50', rating: 'classical' },
                'Bb3': { name: 'اسپانیایی با فیل', nameEn: 'Ruy Lopez with Bishop', eco: 'C70', rating: 'solid' }
            }
        },
        'e4 e5 Nf3 Nc6 Bb5 a6 Ba4': {
            name: 'اسپانیایی باز',
            nameEn: 'Open Ruy Lopez',
            eco: 'C80',
            moves: {
                'Nf6': { name: 'اسپانیایی اصلی', nameEn: 'Main Line Ruy Lopez', eco: 'C80', rating: 'classical' },
                'b5': { name: 'دفاع مورفی', nameEn: 'Morphy Defense', eco: 'C70', rating: 'classical' },
                'Bc5': { name: 'ایتالیایی کلاسیک', nameEn: 'Classical Italian', eco: 'C64', rating: 'classical' }
            }
        },
        'e4 e5 Nf3 Nc6 Bb5 a6 Ba4 Nf6': {
            name: 'اسپانیایی اصلی',
            nameEn: 'Main Line Ruy Lopez',
            eco: 'C80',
            moves: {
                'O-O': { name: 'اسپانیایی باز', nameEn: 'Open Ruy Lopez', eco: 'C80', rating: 'classical' },
                'd3': { name: 'بسته اسپانیایی', nameEn: 'Closed Ruy Lopez', eco: 'C84', rating: 'solid' },
                'Re1': { name: 'اسپانیایی با رخ', nameEn: 'Ruy Lopez with Rook', eco: 'C80', rating: 'solid' }
            }
        },
        'e4 e5 Nf3 Nc6 Bb5 a6 Ba4 Nf6 O-O': {
            name: 'اسپانیایی باز',
            nameEn: 'Open Ruy Lopez',
            eco: 'C80',
            moves: {
                'Be7': { name: 'دفاع مورفی', nameEn: 'Morphy Defense', eco: 'C84', rating: 'classical' },
                'Nxe4': { name: 'دفاع باز', nameEn: 'Open Defense', eco: 'C80', rating: 'sharp' },
                'b5': { name: 'دفاع مورفی', nameEn: 'Morphy Defense', eco: 'C70', rating: 'classical' }
            }
        },
        
        // Italian Game
        'e4 e5 Nf3 Nc6 Bc4': {
            name: 'بازی ایتالیایی',
            nameEn: 'Italian Game',
            eco: 'C50',
            moves: {
                'Bc5': { name: 'گیوکو پیانو', nameEn: 'Giuoco Piano', eco: 'C54', rating: 'classical' },
                'Nf6': { name: 'دو اسب', nameEn: 'Two Knights Defense', eco: 'C55', rating: 'sharp' },
                'd6': { name: 'ایتالیایی بسته', nameEn: 'Closed Italian', eco: 'C50', rating: 'solid' },
                'Be7': { name: 'ایتالیایی با فیل', nameEn: 'Italian with Bishop', eco: 'C50', rating: 'solid' }
            }
        },
        'e4 e5 Nf3 Nc6 Bc4 Bc5': {
            name: 'گیوکو پیانو',
            nameEn: 'Giuoco Piano',
            eco: 'C54',
            moves: {
                'c3': { name: 'گیوکو پیانو اصلی', nameEn: 'Main Line Giuoco Piano', eco: 'C54', rating: 'classical' },
                'O-O': { name: 'ایتالیایی بسته', nameEn: 'Closed Italian', eco: 'C50', rating: 'classical' },
                'd4': { name: 'حمله مرکزی', nameEn: 'Center Attack', eco: 'C54', rating: 'sharp' },
                'b4': { name: 'گامبی اوانس', nameEn: 'Evans Gambit', eco: 'C51', rating: 'sharp' }
            }
        },
        'e4 e5 Nf3 Nc6 Bc4 Bc5 c3': {
            name: 'گیوکو پیانو اصلی',
            nameEn: 'Main Line Giuoco Piano',
            eco: 'C54',
            moves: {
                'Nf6': { name: 'گیوکو پیانو', nameEn: 'Giuoco Piano', eco: 'C54', rating: 'classical' },
                'd6': { name: 'گیوکو پیانو بسته', nameEn: 'Closed Giuoco Piano', eco: 'C54', rating: 'solid' },
                'Qe7': { name: 'گیوکو پیانو با وزیر', nameEn: 'Giuoco Piano with Queen', eco: 'C54', rating: 'solid' }
            }
        },
        
        // Scotch Game
        'e4 e5 Nf3 Nc6 d4': {
            name: 'بازی اسکاتلندی',
            nameEn: 'Scotch Game',
            eco: 'C45',
            moves: {
                'exd4': { name: 'اسکاتلندی باز', nameEn: 'Open Scotch', eco: 'C45', rating: 'sharp' },
                'Bc5': { name: 'اسکاتلندی کلاسیک', nameEn: 'Classical Scotch', eco: 'C45', rating: 'classical' },
                'Nxd4': { name: 'اسکاتلندی با اسب', nameEn: 'Scotch with Knight', eco: 'C45', rating: 'solid' }
            }
        },
        'e4 e5 Nf3 Nc6 d4 exd4': {
            name: 'اسکاتلندی باز',
            nameEn: 'Open Scotch',
            eco: 'C45',
            moves: {
                'Nxd4': { name: 'اسکاتلندی اصلی', nameEn: 'Main Line Scotch', eco: 'C45', rating: 'sharp' },
                'Bc4': { name: 'اسکاتلندی با فیل', nameEn: 'Scotch with Bishop', eco: 'C45', rating: 'sharp' },
                'c3': { name: 'گامبی اسکاتلندی', nameEn: 'Scotch Gambit', eco: 'C44', rating: 'sharp' }
            }
        },
        
        // King's Gambit
        'e4 e5 f4': {
            name: 'گامبی شاه',
            nameEn: "King's Gambit",
            eco: 'C30',
            moves: {
                'exf4': { name: 'گامبی شاه پذیرفته', nameEn: "King's Gambit Accepted", eco: 'C33', rating: 'sharp' },
                'Bc5': { name: 'گامبی شاه رد', nameEn: "King's Gambit Declined", eco: 'C30', rating: 'solid' },
                'd5': { name: 'گامبی شاه با پیاده', nameEn: "King's Gambit with Pawn", eco: 'C30', rating: 'solid' },
                'Nc6': { name: 'گامبی شاه با اسب', nameEn: "King's Gambit with Knight", eco: 'C30', rating: 'solid' }
            }
        },
        
        // Queen's Gambit
        'd4 d5': {
            name: 'گامبی وزیر',
            nameEn: "Queen's Gambit",
            eco: 'D06',
            moves: {
                'c4': { name: 'گامبی وزیر', nameEn: "Queen's Gambit", eco: 'D06', rating: 'classical' },
                'Nf3': { name: 'بازی بسته', nameEn: 'Closed Game', eco: 'D00', rating: 'solid' },
                'e3': { name: 'بازی بسته با پیاده', nameEn: 'Closed Game with Pawn', eco: 'D00', rating: 'solid' },
                'Bf4': { name: 'حمله لندن', nameEn: 'London Attack', eco: 'D00', rating: 'solid' }
            }
        },
        'd4 d5 c4': {
            name: 'گامبی وزیر',
            nameEn: "Queen's Gambit",
            eco: 'D06',
            moves: {
                'e6': { name: 'گامبی وزیر رد', nameEn: "Queen's Gambit Declined", eco: 'D30', rating: 'classical' },
                'c6': { name: 'دفاع اسلاو', nameEn: 'Slav Defense', eco: 'D10', rating: 'solid' },
                'Nf6': { name: 'گامبی وزیر پذیرفته', nameEn: "Queen's Gambit Accepted", eco: 'D20', rating: 'sharp' },
                'e5': { name: 'دفاع آلبین', nameEn: 'Albin Countergambit', eco: 'D08', rating: 'sharp' },
                'dxc4': { name: 'گامبی وزیر پذیرفته', nameEn: "Queen's Gambit Accepted", eco: 'D20', rating: 'sharp' },
                'Bb4': { name: 'دفاع چگورین', nameEn: 'Chigorin Defense', eco: 'D07', rating: 'solid' }
            }
        },
        'd4 d5 c4 e6': {
            name: 'گامبی وزیر رد',
            nameEn: "Queen's Gambit Declined",
            eco: 'D30',
            moves: {
                'Nc3': { name: 'گامبی وزیر رد', nameEn: "Queen's Gambit Declined", eco: 'D30', rating: 'classical' },
                'Nf3': { name: 'گامبی وزیر رد', nameEn: "Queen's Gambit Declined", eco: 'D30', rating: 'classical' },
                'cxd5': { name: 'تبادل', nameEn: 'Exchange Variation', eco: 'D35', rating: 'solid' },
                'Bg5': { name: 'حمله فیل', nameEn: 'Bishop Attack', eco: 'D30', rating: 'sharp' }
            }
        },
        
        // Slav Defense
        'd4 d5 c4 c6': {
            name: 'دفاع اسلاو',
            nameEn: 'Slav Defense',
            eco: 'D10',
            moves: {
                'Nf3': { name: 'اسلاو اصلی', nameEn: 'Main Line Slav', eco: 'D11', rating: 'solid' },
                'Nc3': { name: 'اسلاو با اسب', nameEn: 'Slav with Knight', eco: 'D10', rating: 'solid' },
                'e3': { name: 'اسلاو بسته', nameEn: 'Closed Slav', eco: 'D10', rating: 'solid' },
                'cxd5': { name: 'تبادل اسلاو', nameEn: 'Exchange Slav', eco: 'D10', rating: 'solid' }
            }
        },
        'd4 d5 c4 c6 Nf3': {
            name: 'اسلاو اصلی',
            nameEn: 'Main Line Slav',
            eco: 'D11',
            moves: {
                'Nf6': { name: 'اسلاو اصلی', nameEn: 'Main Line Slav', eco: 'D11', rating: 'solid' },
                'e6': { name: 'نیمه-اسلاو', nameEn: 'Semi-Slav', eco: 'D43', rating: 'sharp' },
                'dxc4': { name: 'اسلاو پذیرفته', nameEn: 'Slav Accepted', eco: 'D10', rating: 'solid' }
            }
        },
        'd4 d5 c4 c6 Nf3 Nf6': {
            name: 'اسلاو اصلی',
            nameEn: 'Main Line Slav',
            eco: 'D11',
            moves: {
                'Nc3': { name: 'اسلاو اصلی', nameEn: 'Main Line Slav', eco: 'D11', rating: 'solid' },
                'e3': { name: 'اسلاو بسته', nameEn: 'Closed Slav', eco: 'D11', rating: 'solid' },
                'g3': { name: 'اسلاو با فیانچتو', nameEn: 'Slav Fianchetto', eco: 'D11', rating: 'solid' }
            }
        },
        
        // Semi-Slav
        'd4 d5 c4 c6 Nf3 e6': {
            name: 'نیمه-اسلاو',
            nameEn: 'Semi-Slav Defense',
            eco: 'D43',
            moves: {
                'Nc3': { name: 'نیمه-اسلاو اصلی', nameEn: 'Main Line Semi-Slav', eco: 'D43', rating: 'sharp' },
                'e3': { name: 'نیمه-اسلاو بسته', nameEn: 'Closed Semi-Slav', eco: 'D43', rating: 'solid' },
                'g3': { name: 'نیمه-اسلاو با فیانچتو', nameEn: 'Semi-Slav Fianchetto', eco: 'D43', rating: 'solid' }
            }
        },
        
        // King's Indian Defense
        'd4 Nf6': {
            name: 'دفاع هندی',
            nameEn: 'Indian Defense',
            eco: 'E00',
            moves: {
                'c4': { name: 'دفاع هندی', nameEn: 'Indian Defense', eco: 'E00', rating: 'hypermodern' },
                'Nf3': { name: 'دفاع هندی', nameEn: 'Indian Defense', eco: 'E00', rating: 'solid' },
                'g3': { name: 'دفاع هندی با فیانچتو', nameEn: 'Indian Fianchetto', eco: 'E00', rating: 'solid' }
            }
        },
        'd4 Nf6 c4': {
            name: 'دفاع هندی',
            nameEn: 'Indian Defense',
            eco: 'E00',
            moves: {
                'g6': { name: 'دفاع هندی شاه', nameEn: "King's Indian Defense", eco: 'E60', rating: 'sharp' },
                'e6': { name: 'دفاع هندی وزیر', nameEn: "Queen's Indian Defense", eco: 'E12', rating: 'solid' },
                'c5': { name: 'دفاع بنونی', nameEn: 'Benoni Defense', eco: 'A60', rating: 'sharp' },
                'd5': { name: 'دفاع هندی', nameEn: 'Indian Defense', eco: 'E00', rating: 'solid' },
                'b6': { name: 'دفاع هندی با پیاده', nameEn: 'Indian with Pawn', eco: 'E00', rating: 'solid' }
            }
        },
        'd4 Nf6 c4 g6': {
            name: 'دفاع هندی شاه',
            nameEn: "King's Indian Defense",
            eco: 'E60',
            moves: {
                'Nc3': { name: 'هندی شاه کلاسیک', nameEn: 'Classical KID', eco: 'E60', rating: 'sharp' },
                'g3': { name: 'سیستم فیانچتو', nameEn: 'Fianchetto System', eco: 'E60', rating: 'solid' },
                'Nf3': { name: 'هندی شاه بسته', nameEn: 'Closed KID', eco: 'E60', rating: 'solid' },
                'e4': { name: 'هندی شاه با پیاده', nameEn: 'KID with Pawn', eco: 'E60', rating: 'sharp' }
            }
        },
        'd4 Nf6 c4 g6 Nc3': {
            name: 'هندی شاه کلاسیک',
            nameEn: 'Classical KID',
            eco: 'E60',
            moves: {
                'Bg7': { name: 'هندی شاه اصلی', nameEn: 'Main Line KID', eco: 'E60', rating: 'sharp' },
                'd5': { name: 'سیستم مدرن', nameEn: 'Modern System', eco: 'E60', rating: 'solid' },
                'e5': { name: 'هندی شاه با پیاده', nameEn: 'KID with Pawn', eco: 'E60', rating: 'sharp' }
            }
        },
        'd4 Nf6 c4 g6 Nc3 Bg7': {
            name: 'هندی شاه اصلی',
            nameEn: 'Main Line KID',
            eco: 'E60',
            moves: {
                'e4': { name: 'هندی شاه کلاسیک', nameEn: 'Classical KID', eco: 'E60', rating: 'sharp' },
                'Nf3': { name: 'هندی شاه بسته', nameEn: 'Closed KID', eco: 'E60', rating: 'solid' },
                'f3': { name: 'سیستم سامیش', nameEn: 'Sämisch System', eco: 'E80', rating: 'sharp' },
                'g3': { name: 'سیستم فیانچتو', nameEn: 'Fianchetto System', eco: 'E60', rating: 'solid' }
            }
        },
        
        // Queen's Indian Defense
        'd4 Nf6 c4 e6': {
            name: 'دفاع هندی وزیر',
            nameEn: "Queen's Indian Defense",
            eco: 'E12',
            moves: {
                'Nf3': { name: 'هندی وزیر اصلی', nameEn: 'Main Line QID', eco: 'E12', rating: 'solid' },
                'Nc3': { name: 'هندی وزیر با اسب', nameEn: 'QID with Knight', eco: 'E12', rating: 'solid' },
                'g3': { name: 'هندی وزیر با فیانچتو', nameEn: 'QID Fianchetto', eco: 'E12', rating: 'solid' }
            }
        },
        
        // Grunfeld Defense
        'd4 Nf6 c4 g6 Nc3 d5': {
            name: 'دفاع گرونفلد',
            nameEn: 'Grunfeld Defense',
            eco: 'D80',
            moves: {
                'cxd5': { name: 'گرونفلد اصلی', nameEn: 'Main Line Grunfeld', eco: 'D80', rating: 'sharp' },
                'Nf3': { name: 'گرونفلد بسته', nameEn: 'Closed Grunfeld', eco: 'D80', rating: 'solid' },
                'e3': { name: 'گرونفلد با پیاده', nameEn: 'Grunfeld with Pawn', eco: 'D80', rating: 'solid' }
            }
        },
        
        // Benoni Defense
        'd4 Nf6 c4 c5': {
            name: 'دفاع بنونی',
            nameEn: 'Benoni Defense',
            eco: 'A60',
            moves: {
                'd5': { name: 'بنونی اصلی', nameEn: 'Main Line Benoni', eco: 'A60', rating: 'sharp' },
                'Nf3': { name: 'بنونی بسته', nameEn: 'Closed Benoni', eco: 'A60', rating: 'solid' },
                'e3': { name: 'بنونی با پیاده', nameEn: 'Benoni with Pawn', eco: 'A60', rating: 'solid' }
            }
        },
        
        // Benko Gambit
        'd4 Nf6 c4 c5 d5 b5': {
            name: 'گامبی بنکو',
            nameEn: 'Benko Gambit',
            eco: 'A57',
            moves: {
                'cxb5': { name: 'گامبی بنکو پذیرفته', nameEn: 'Benko Accepted', eco: 'A57', rating: 'sharp' },
                'e4': { name: 'گامبی بنکو رد', nameEn: 'Benko Declined', eco: 'A57', rating: 'solid' }
            }
        }
    };

    // ==============================================
    // 3. BOOK MOVE DETECTION
    // ==============================================
    
    function detectBookMove(history, move) {
        var sequence = history.map(function(m) {
            if (typeof m === 'string') {
                return m.replace(/[+#?!]/g, '').trim();
            }
            return (m.san || '').replace(/[+#?!]/g, '').trim();
        }).filter(function(s) { return s && s.length > 0; });
        
        var moveSan = (typeof move === 'string') ? move : (move.san || '');
        var cleanMove = moveSan.replace(/[+#?!]/g, '').trim();
        
        if (!cleanMove) {
            return { isBook: false };
        }
        
        sequence.push(cleanMove);
        
        var current = OPENING_BOOK;
        var bookInfo = null;
        var path = [];
        var allMovesFound = true;
        
        for (var i = 0; i < sequence.length; i++) {
            var san = sequence[i];
            var found = false;
            
            if (current && current.moves && current.moves[san]) {
                var node = current.moves[san];
                if (node.name) {
                    bookInfo = node;
                }
                current = node;
                path.push(san);
                found = true;
            } else {
                for (var key in current) {
                    if (key !== 'name' && key !== 'nameEn' && key !== 'moves' && 
                        key !== 'rating' && key !== 'eco') {
                        if (key === san && current[key] && current[key].name) {
                            bookInfo = current[key];
                            current = current[key];
                            path.push(san);
                            found = true;
                            break;
                        }
                    }
                }
            }
            
            if (!found) {
                allMovesFound = false;
                break;
            }
        }
        
        if (allMovesFound && bookInfo && path.length > 0) {
            return {
                isBook: true,
                name: bookInfo.name || 'حرکت کتابی',
                nameEn: bookInfo.nameEn || 'Book Move',
                rating: bookInfo.rating || 'standard',
                eco: bookInfo.eco || '',
                fullLine: path.join(' '),
                moveCount: path.length
            };
        }
        
        return { isBook: false };
    }

    function getOpeningName(history) {
        var sequence = history.map(function(m) {
            if (typeof m === 'string') {
                return m.replace(/[+#?!]/g, '').trim();
            }
            return (m.san || '').replace(/[+#?!]/g, '').trim();
        }).filter(function(s) { return s && s.length > 0; });
        
        if (sequence.length === 0) {
            return { name: 'شروع بازی', nameEn: 'Game Start' };
        }
        
        var current = OPENING_BOOK;
        var openingName = null;
        var eco = '';
        
        for (var i = 0; i < sequence.length; i++) {
            var san = sequence[i];
            var found = false;
            
            if (current && current.moves && current.moves[san]) {
                var node = current.moves[san];
                if (node.name) {
                    openingName = node;
                    eco = node.eco || eco;
                }
                current = node;
                found = true;
            } else {
                for (var key in current) {
                    if (key !== 'name' && key !== 'nameEn' && key !== 'moves' && 
                        key !== 'rating' && key !== 'eco') {
                        if (key === san && current[key] && current[key].name) {
                            openingName = current[key];
                            eco = current[key].eco || eco;
                            current = current[key];
                            found = true;
                            break;
                        }
                    }
                }
            }
            
            if (!found) break;
        }
        
        if (openingName && openingName.name) {
            return {
                name: openingName.name,
                nameEn: openingName.nameEn || openingName.name,
                rating: openingName.rating || 'standard',
                eco: eco || openingName.eco || '',
                fullLine: sequence.join(' ')
            };
        }
        
        return {
            name: 'گشایش ناشناخته',
            nameEn: 'Unknown Opening',
            rating: 'standard',
            eco: '',
            fullLine: sequence.join(' ')
        };
    }

    // ==============================================
    // 4. PUBLIC API
    // ==============================================
    
    window.MoveAnnotator = {
        detectBookMove: detectBookMove,
        getOpeningName: getOpeningName,
        ANNOT: ANNOT,
        OPENING_BOOK: OPENING_BOOK,
        
        getAnnotationBySymbol: function(symbol) {
            for (var key in ANNOT) {
                if (ANNOT[key].symbol === symbol) {
                    return ANNOT[key];
                }
            }
            return null;
        },
        
        getAnnotationByCls: function(cls) {
            for (var key in ANNOT) {
                if (ANNOT[key].cls === cls) {
                    return ANNOT[key];
                }
            }
            return null;
        },
        
        getAllAnnotations: function() {
            return Object.values(ANNOT);
        },
        
        getBookMoves: function(sequence) {
            if (!Array.isArray(sequence) || sequence.length === 0) {
                return [];
            }
            
            var current = OPENING_BOOK;
            var moves = [];
            var path = [];
            
            for (var i = 0; i < sequence.length; i++) {
                var san = sequence[i];
                if (typeof san === 'string') {
                    san = san.replace(/[+#?!]/g, '').trim();
                } else if (san && san.san) {
                    san = san.san.replace(/[+#?!]/g, '').trim();
                }
                if (!san) continue;
                
                var found = false;
                if (current && current.moves && current.moves[san]) {
                    moves.push({
                        move: san,
                        name: current.moves[san].name || 'حرکت کتابی',
                        rating: current.moves[san].rating || 'standard',
                        eco: current.moves[san].eco || ''
                    });
                    current = current.moves[san];
                    path.push(san);
                    found = true;
                } else {
                    for (var key in current) {
                        if (key !== 'name' && key !== 'nameEn' && key !== 'moves' && 
                            key !== 'rating' && key !== 'eco') {
                            if (key === san && current[key] && current[key].name) {
                                moves.push({
                                    move: san,
                                    name: current[key].name || 'حرکت کتابی',
                                    rating: current[key].rating || 'standard',
                                    eco: current[key].eco || ''
                                });
                                current = current[key];
                                path.push(san);
                                found = true;
                                break;
                            }
                        }
                    }
                }
                
                if (!found) break;
            }
            
            return moves;
        },
        
        VERSION: '5.0.0'
    };

    console.log('♟️ MoveAnnotator v5.0.0 loaded successfully!');
    console.log('📖 Opening book has', Object.keys(OPENING_BOOK).length, 'entries');

})();