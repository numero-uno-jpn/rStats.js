/** The registered symbol of the mark */
export declare const DATA_MARK: unique symbol;
/** Marks `x` as the user's data (in place) and returns it */
export declare function markData<T>(x: T): T;
/** Whether `x` carries the mark */
export declare function isMarkedData(x: unknown): boolean;
