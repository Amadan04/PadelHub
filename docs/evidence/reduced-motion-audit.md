# Reduced-motion audit (P8)

How it's switched on: the OS setting `prefers-reduced-motion: reduce`, or **Me → Reduce motion** (stored in `prefs.reduceMotion`; it overrides the OS either way). `App.tsx` wraps the app in framer-motion `<MotionConfig reducedMotion="always" | "never" | "user">`, and every component reads `useReducedMotionConfig()`.

| Motion (spec/06, spec/08) | Normal | Reduced | Where |
|---|---|---|---|
| Route transitions (fwd/back/tab/zoom/rise/flip) | 3D transforms, 640–950 ms | 260 ms opacity fade | `lib/motion.ts` `pageMotion`, `app/shell/PageTransition.tsx` |
| List items (club cards, bookings, alerts, admin cards, reported reviews) | rise + rotateX, 70 ms stagger (capped at 8 items) | fade, no stagger | `listItemMotion`, `components/ui/Stagger.tsx`, `Play.tsx`, `AlertsPage.tsx` |
| Sheets | slide up + rotateX + scale | fade | `sheetMotion`, `components/ui/Sheet.tsx` |
| Toasts | drop + rotateX | fade | `toastMotion`, `components/ui/Toast.tsx` |
| Bars (Reports) | scaleY / scaleX grow | shown at full size | `barMotion`, `components/ui/Data.tsx` |
| Club card tilt | pointer-driven rotate (fine pointers only) | off | `Play.tsx` `tilt` |
| Button spinner | spin | static ring (`motion-reduce:animate-none`) | `Button.tsx` |
| 3D hero | auto-orbit, camera glide, rally speed-up on tap | no auto-orbit, camera cuts, no speed-up | `CameraRig.tsx`, `Rally.tsx` |
| 3D confirmation | confetti burst | one static ball and a single ring | `Celebration.tsx` |
| 3D picker | pulsing selection outline | static outline | `PickerCourts.tsx` |
| Poster → canvas swap | 500 ms opacity | same (opacity only) | `CourtCanvas.tsx` |

Only `transform`, `opacity` and `filter` animate. Checked by hand in Chromium with DevTools "Emulate CSS prefers-reduced-motion: reduce" and with the Me toggle on each screen at 390×844 and 1280×760. Unit tests cover the toggle (`me.test.tsx`) and the motion helpers' reduced variants (`lib/motion.test.ts`).
