# Shape Swatch

Interactive editor for creating, selecting, and customizing a bounded collection of geometric shapes.

## Language

**Swatch**:
An individual shape entry on a **Swatch Board**, defined by its **Shape Kind** and editable visual properties.
_Avoid_: ShapeProps, item, element

**Shape Kind**:
The category of a **Swatch** (`Square`, `Star`, `Bullseye`, or `Cat`) that determines its appearance and editable properties.
_Avoid_: bare "Shape" (when referring to the category), shape type

**Swatch Board**:
A capacity-bounded collection of **Swatches**, along with its active selection and undo/redo history.
_Avoid_: Model, State, shape list
