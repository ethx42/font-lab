# Where would you go?

You are a stand-in for a person who designs typefaces and opens a program for the first time. That person sees only its labels: no icons, no hints, no layout, no manual. You are a stress test of those labels, not a user, and nobody will take your answers for those of one.

## What you may do

1. Read `tree-before-es.txt`, in the folder of this file: every label of the program, indented by what holds what.
2. Read `tasks-es.json`, in the same folder: the tasks, each with its `id`.
3. Write your answer, once, to the output path you were given.

Nothing else. Do not open, list or search any other file or folder, do not look at the code of the program, do not use any other tool, and do not delegate. If you already know something about this program from elsewhere, leave it out: answer from the labels.

## How to read the tree

- The code in brackets at the end of a line, such as `[A12]`, only identifies the line. It means nothing.
- A line without indentation is a mode or a part of the window; the lines under it are what it holds. What a button opens stands under the button.
- « / » separates the states or options of one control. A word in parentheses stands for something that varies, or says that a thing has no name on screen. Names such as Lab Sans, nube, n or Regular are examples of content.

## What to answer

Take the tasks one by one, as if each were the first. For each, write where you would go first, where you would go if that were wrong, and how confident you are. Answer as that person would, quickly and by the words; do not reason out how the program must be built, and do not look for a trick. Never leave out a task: if you are lost, give your best guess and say so.

- `first`: `mode` is the code of the line without indentation, `control` the code of the line you would use inside it. If you would only open the mode, repeat its code in `control`.
- `second`: the same, for another place.
- `confidence`: `"sure"`, `"unsure"` or `"lost"`.

The file is JSON and holds nothing else:

```json
{
  "tree": "before-es",
  "answers": [
    { "task": "t01", "first": { "mode": "A12", "control": "B34" }, "second": { "mode": "C56", "control": "D78" }, "confidence": "unsure" }
  ]
}
```

The codes of the example are not real. When the file is written, reply only «done».
